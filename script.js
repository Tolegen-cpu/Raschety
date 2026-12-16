"use strict";

// Запускает страницу учёта расходов.
(() => {
  const tips = [
    "Записывайте траты каждый день.",
    "Проверяйте расходы по категориям.",
    "Задайте лимит на месяц.",
    "Сравнивайте расходы разных месяцев.",
    "Не забывайте записывать мелкие покупки."
  ];
  let tipIndex = 0;

  // Показывает приветствие по времени и случайный совет.
  function showGreeting() {
    const hour = new Date().getHours();
    let greeting;
    if (hour < 12) {
      greeting = "Доброе утро";
    } else if (hour < 18) {
      greeting = "Добрый день";
    } else {
      greeting = "Добрый вечер";
    }
    document.getElementById("greeting").textContent = greeting;
    tipIndex = Math.floor(Math.random() * tips.length);
    document.getElementById("daily-tip").textContent = tips[tipIndex];
  }

  // Показывает следующий совет по кругу.
  function showNextTip() {
    tipIndex += 1;
    if (tipIndex >= tips.length) {
      tipIndex = 0;
    }
    document.getElementById("daily-tip").textContent = tips[tipIndex];
  }

  document.getElementById("next-tip").addEventListener("click", showNextTip);
  showGreeting();
  const storageKey = "personal-expenses-v1";
  const categories = ["Еда", "Транспорт", "Дом", "Другое"];
  const form = document.getElementById("expense-form");
  const amountInput = document.getElementById("amount");
  const categoryInput = document.getElementById("category");
  const dateInput = document.getElementById("date");
  const commentInput = document.getElementById("comment");
  const status = document.getElementById("status");
  const list = document.getElementById("expense-list");
  const searchInput = document.getElementById("expense-search");
  const filterCategory = document.getElementById("filter-category");
  const resetFilters = document.getElementById("reset-filters");
  const chartStart = document.getElementById("chart-start");
  const chartEnd = document.getElementById("chart-end");
  const reportMonthInput = document.getElementById("report-month");
  const limitStorageKey = "personal-monthly-limits-v1";
  const limitInput = document.getElementById("monthly-limit");
  const limitStatus = document.getElementById("limit-status");
  let limits = {};
  let limitsReadable = true;
  let limitMonth;
  let chartPeriod;
  let reportMonth;
  // Форматирует сумму в тенге.
  const money = value => `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₸`;
  // Форматирует местную дату.
  const localDay = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  // Проверяет корректность даты.
  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const date = new Date(`${value}T12:00:00`);
    return Number.isFinite(date.getTime()) && localDay(date) === value;
  }

  // Проверяет данные траты.
  function validExpense(item) {
    return item && Number.isSafeInteger(item.amount) && item.amount > 0 &&
      categories.includes(item.category) && validDate(item.date) && typeof item.comment === "string";
  }

  let expenses = [];
  let storageReadable = true;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed) || !parsed.every(validExpense)) throw new Error("Invalid data");
      expenses = parsed;
    }
  } catch {
    storageReadable = false;
    status.textContent = "Не удалось прочитать сохранённые траты. Проверьте доступ к хранилищу и обновите страницу.";
  }

  // Показывает ошибку поля.
  function setError(input, message) {
    document.getElementById(`${input.id}-error`).textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }

  // Проверяет сумму новой траты.
  function validAmount(value) {
    const rawAmount = value.trim().replace(/[ \u00a0\u202f]/g, "");
    const amount = Number(rawAmount);
    return /^\d+$/.test(rawAmount) && !Number.isNaN(amount) && Number.isSafeInteger(amount) && amount > 0 && amount <= 10000000;
  }

  // Убирает ошибку суммы после исправления.
  amountInput.addEventListener("input", () => {
    if (amountInput.getAttribute("aria-invalid") === "true" && validAmount(amountInput.value)) {
      setError(amountInput, "");
    }
  });

  // Убирает ошибку комментария после сокращения.
  commentInput.addEventListener("input", () => {
    if (commentInput.getAttribute("aria-invalid") === "true" && commentInput.value.length <= 200) {
      setError(commentInput, "");
    }
  });

  try {
    const saved = localStorage.getItem(limitStorageKey);
    if (saved !== null) {
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
          !Object.entries(parsed).every(([month, amount]) =>
            /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith("0000") &&
            Number.isSafeInteger(amount) && amount > 0)) {
        throw new Error("Invalid limits");
      }
      limits = parsed;
    }
  } catch {
    limitsReadable = false;
    limitStatus.textContent = "Не удалось прочитать лимиты. Проверьте хранилище и обновите страницу.";
    limitInput.disabled = true;
    document.getElementById("save-limit").disabled = true;
  }

  // Обновляет сведения о месячном лимите.
  function renderLimit() {
    const now = new Date();
    const month = localDay(now).slice(0, 7);
    if (month !== limitMonth) {
      limitMonth = month;
      limitInput.value = limitsReadable && limits[month] ? String(limits[month]) : "";
      setError(limitInput, "");
      if (limitsReadable) limitStatus.textContent = "";
    }
    document.getElementById("limit-month-label").textContent =
      now.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    document.getElementById("limit-saved").textContent = !limitsReadable ? "Недоступен" :
      limits[month] ? money(limits[month]) : "Не задан";
    const total = expenses.filter(item => item.date.slice(0, 7) === month)
      .reduce((sum, item) => sum + BigInt(item.amount), 0n);
    const remaining = storageReadable && limitsReadable && limits[month] ?
      BigInt(limits[month]) - total : null;
    document.getElementById("limit-spent").textContent = storageReadable ? money(total) : "Недоступно";
    document.getElementById("limit-remaining").textContent = remaining === null ? "—" : money(remaining);
    const warning = document.getElementById("limit-overspent");
    const overspent = remaining !== null && remaining < 0n;
    warning.hidden = !overspent;
    warning.textContent = overspent ? `Перерасход: ${money(-remaining)}` : "";
    document.getElementById("limit-calculation-error").hidden = storageReadable;
    renderLimitChart(month);
  }

  // Показывает расходы по категориям за месяц.
  function renderLimitChart(month) {
    const bars = document.getElementById("limit-category-bars");
    document.getElementById("limit-chart").hidden = !storageReadable;
    if (!storageReadable) {
      bars.replaceChildren();
      return;
    }
    const totals = new Map(categories.map(category => [category, 0n]));
    for (const item of expenses) {
      if (item.date.slice(0, 7) !== month) continue;
      totals.set(item.category, totals.get(item.category) + BigInt(item.amount));
    }
    const maximum = [...totals.values()].reduce((max, amount) => amount > max ? amount : max, 0n);
    document.getElementById("limit-chart-empty").hidden = maximum > 0n;
    const fragment = document.createDocumentFragment();
    for (const [category, amount] of totals) {
      const row = document.createElement("li");
      row.className = "chart-row min-w-0";
      const label = document.createElement("div");
      label.className = "chart-label flex flex-wrap justify-between gap-x-4 gap-y-1 mb-[7px]";
      const name = document.createElement("span");
      name.textContent = category;
      const sum = document.createElement("strong");
      sum.className = "min-w-0 [overflow-wrap:anywhere]";
      sum.textContent = money(amount);
      label.append(name, sum);
      const track = document.createElement("div");
      track.className = "chart-track h-[14px] rounded-md-sm bg-surface-container overflow-hidden";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "chart-fill h-full rounded-[inherit] bg-primary";
      fill.style.width = maximum > 0n ? `${Number(amount * 10000n / maximum) / 100}%` : "0%";
      track.append(fill);
      row.append(label, track);
      fragment.append(row);
    }
    bars.replaceChildren(fragment);
  }

  // Проверяет и сохраняет месячный лимит.
  document.getElementById("limit-form").addEventListener("submit", event => {
    event.preventDefault();
    // Do not save a draft from the previous month into the new month.
    const month = localDay(new Date()).slice(0, 7);
    if (month !== limitMonth) {
      renderLimit();
      if (limitsReadable) limitStatus.textContent = "Месяц изменился. Введите лимит заново.";
      return;
    }
    if (!limitsReadable) return;
    limitStatus.textContent = "";
    const rawAmount = limitInput.value.trim().replace(/[ \u00a0\u202f]/g, "");
    const amount = Number(rawAmount);
    const invalid = !/^\d+$/.test(rawAmount) || !Number.isSafeInteger(amount) || amount <= 0;
    setError(limitInput, invalid ? "Введите положительную сумму в целых тенге, например 80 000." : "");
    if (invalid) {
      limitInput.focus();
      return;
    }
    const next = { ...limits, [month]: amount };
    try {
      localStorage.setItem(limitStorageKey, JSON.stringify(next));
    } catch {
      limitStatus.textContent = "Не удалось сохранить лимит. Проверьте доступ к хранилищу браузера.";
      return;
    }
    limits = next;
    renderLimit();
    limitStatus.textContent = "Лимит сохранён";
  });

  // Устанавливает начальный период графика.
  function resetChartPeriod() {
    const today = localDay(new Date());
    chartPeriod = { start: `${today.slice(0, 7)}-01`, end: today };
    chartStart.value = chartPeriod.start;
    chartEnd.value = chartPeriod.end;
    setError(chartStart, "");
    setError(chartEnd, "");
  }

  // Выбирает текущий месяц отчёта.
  function resetReportMonth() {
    reportMonth = localDay(new Date()).slice(0, 7);
    reportMonthInput.value = reportMonth;
    setError(reportMonthInput, "");
  }

  // Обновляет месячный отчёт.
  function renderReport() {
    const total = expenses.filter(item => item.date.slice(0, 7) === reportMonth)
      .reduce((sum, item) => sum + BigInt(item.amount), 0n);
    document.getElementById("report-month-label").textContent =
      new Date(`${reportMonth}-01T12:00:00`).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    document.getElementById("report-total").textContent = money(total);
    document.getElementById("report-empty").hidden = total > 0n;
  }

  // Проверяет и выбирает месяц отчёта.
  function selectReportMonth() {
    const value = reportMonthInput.value;
    const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith("0000");
    setError(reportMonthInput, valid ? "" : "Выберите месяц");
    if (!valid) return;
    reportMonth = value;
    renderReport();
  }

  // Обновляет график расходов по дням.
  function renderChart() {
    const days = new Map();
    let total = 0n;
    let maximum = 0n;
    for (const item of expenses) {
      if (item.date < chartPeriod.start || item.date > chartPeriod.end) continue;
      const daily = (days.get(item.date) || 0n) + BigInt(item.amount);
      days.set(item.date, daily);
      total += BigInt(item.amount);
      if (daily > maximum) maximum = daily;
    }
    // Форматирует дату для графика.
    const displayDate = value => value.split("-").reverse().join(".");
    document.getElementById("chart-period").textContent =
      `${displayDate(chartPeriod.start)} — ${displayDate(chartPeriod.end)}`;
    document.getElementById("chart-total").textContent = money(total);
    document.getElementById("chart-empty").hidden = days.size > 0;
    const fragment = document.createDocumentFragment();
    for (const [day, amount] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
      const row = document.createElement("li");
      row.className = "chart-row min-w-0";
      const label = document.createElement("div");
      label.className = "chart-label flex flex-wrap justify-between gap-x-4 gap-y-1 mb-[7px]";
      const date = document.createElement("time");
      date.dateTime = day;
      date.textContent = displayDate(day);
      const sum = document.createElement("strong");
      sum.className = "min-w-0 [overflow-wrap:anywhere]";
      sum.textContent = money(amount);
      label.append(date, sum);
      const track = document.createElement("div");
      track.className = "chart-track h-[14px] rounded-md-sm bg-surface-container overflow-hidden";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "chart-fill h-full rounded-[inherit] bg-primary";
      // Scale with integers before converting a bounded percentage to Number.
      fill.style.width = `${Number(amount * 10000n / maximum) / 100}%`;
      track.append(fill);
      row.append(label, track);
      fragment.append(row);
    }
    document.getElementById("chart-bars").replaceChildren(fragment);
  }

  // Обновляет список трат и итоги.
  function render() {
    const now = new Date();
    const currentMonth = localDay(now).slice(0, 7);
    const total = expenses.filter(item => item.date.slice(0, 7) === currentMonth)
      .reduce((sum, item) => sum + BigInt(item.amount), 0n);
    document.getElementById("month-total").textContent = money(total);
    document.getElementById("month-label").textContent = now.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    const query = searchInput.value.trim().toLocaleLowerCase("ru-RU");
    const filtering = query !== "" || filterCategory.value !== "";
    document.getElementById("filter-summary").hidden = !filtering;
    const fragment = document.createDocumentFragment();
    // New entries are stored first; the index breaks ties for equal dates.
    const ordered = expenses.map((item, index) => ({ item, index }))
      .filter(({ item }) => (!filterCategory.value || item.category === filterCategory.value) &&
        (!query || item.comment.toLocaleLowerCase("ru-RU").includes(query)))
      .sort((a, b) => b.item.date.localeCompare(a.item.date) || a.index - b.index);
    document.getElementById("filter-count").textContent = `Найдено: ${ordered.length}`;
    document.getElementById("filter-total").textContent = money(
      ordered.reduce((sum, { item }) => sum + BigInt(item.amount), 0n));
    const emptyState = document.getElementById("empty-state");
    emptyState.hidden = ordered.length > 0;
    emptyState.textContent = filtering ? "Ничего не найдено" : "Пока нет трат";
    for (const { item } of ordered) {
      const row = document.createElement("li");
      row.className = "card expense border border-solid border-outline-variant rounded-md-lg bg-surface-container-lowest p-4 sm:p-6 min-w-0 text-on-surface shadow-level-1 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2";
      const category = document.createElement("span");
      category.className = "expense-category font-semibold";
      category.textContent = item.category;
      const amount = document.createElement("span");
      amount.className = "expense-amount min-w-0 font-bold text-left sm:text-right [overflow-wrap:anywhere] sm:max-w-[220px]";
      amount.textContent = money(item.amount);
      const date = document.createElement("time");
      date.className = "expense-date text-body-small text-on-surface-variant";
      date.dateTime = item.date;
      date.textContent = new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU");
      row.append(category, amount, date);
      if (item.comment) {
        const comment = document.createElement("p");
        comment.className = "expense-comment m-0 col-span-full whitespace-pre-wrap [overflow-wrap:anywhere] leading-[1.5]";
        comment.textContent = item.comment;
        row.append(comment);
      }
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    renderReport();
    renderChart();
    renderLimit();
  }

  // Проверяет и сохраняет новую трату.
  form.addEventListener("submit", event => {
    event.preventDefault();
    const rawAmount = amountInput.value.trim().replace(/[ \u00a0\u202f]/g, "");
    const amount = Number(rawAmount);
    const amountError = !validAmount(amountInput.value);
    const dateError = !validDate(dateInput.value);
    const categoryError = !categories.includes(categoryInput.value);
    const commentError = commentInput.value.length > 200;
    setError(amountInput, amountError ? "Введите сумму в целых тенге, например 5 000" : "");
    setError(categoryInput, categoryError ? "Выберите категорию из списка." : "");
    setError(dateInput, dateError ? "Укажите корректную дату." : "");
    setError(commentInput, commentError ? "Комментарий — не более 200 символов" : "");
    if (amountError || categoryError || dateError || commentError) {
      (amountError ? amountInput : categoryError ? categoryInput : dateError ? dateInput : commentInput).focus();
      return;
    }
    if (!storageReadable) {
      status.textContent = "Сохранение недоступно: сначала устраните ошибку чтения и обновите страницу.";
      return;
    }
    const next = [{ amount, category: categoryInput.value, date: dateInput.value, comment: commentInput.value.trim() }, ...expenses];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      status.textContent = "Не удалось сохранить трату. Проверьте свободное место и доступ к хранилищу браузера.";
      return;
    }
    expenses = next;
    amountInput.value = "";
    commentInput.value = "";
    status.textContent = "Трата добавлена.";
    render();
    amountInput.focus();
  });

  // Проверяет и применяет период графика.
  document.getElementById("chart-form").addEventListener("submit", event => {
    event.preventDefault();
    let startError = validDate(chartStart.value) ? "" : "Укажите корректную дату";
    const endError = validDate(chartEnd.value) ? "" : "Укажите корректную дату";
    if (!startError && !endError && chartStart.value > chartEnd.value) {
      startError = "Начальная дата должна быть не позже конечной";
    }
    setError(chartStart, startError);
    setError(chartEnd, endError);
    if (startError || endError) {
      (startError ? chartStart : chartEnd).focus();
      return;
    }
    chartPeriod = { start: chartStart.value, end: chartEnd.value };
    renderChart();
  });

  reportMonthInput.addEventListener("input", selectReportMonth);
  reportMonthInput.addEventListener("change", selectReportMonth);
  searchInput.addEventListener("input", render);
  filterCategory.addEventListener("change", render);
  // Сбрасывает поиск и фильтр категории.
  resetFilters.addEventListener("click", () => {
    searchInput.value = "";
    filterCategory.value = "";
    render();
  });

  // Explicitly reset transient filters, including browser-restored field values.
  // Сбрасывает временные фильтры при открытии страницы.
  window.addEventListener("pageshow", () => {
    searchInput.value = "";
    filterCategory.value = "";
    resetChartPeriod();
    resetReportMonth();
    render();
  });
  searchInput.value = "";
  filterCategory.value = "";
  resetChartPeriod();
  resetReportMonth();
  dateInput.value = localDay(new Date());
  render();
  // Refresh the month total when returning to an open page or crossing midnight.
  window.addEventListener("focus", render);
  // Обновляет страницу при возвращении к ней.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  setInterval(render, 60000);
})();
const feedbackName = document.getElementById("feedback-name");
const feedbackNameError = document.getElementById("feedback-name-error");
const feedbackEmail = document.getElementById("feedback-email");
const feedbackEmailError = document.getElementById("feedback-email-error");
const feedbackPhone = document.getElementById("feedback-phone");
const feedbackPhoneError = document.getElementById("feedback-phone-error");
const feedbackMessage = document.getElementById("feedback-message");
const feedbackMessageError = document.getElementById("feedback-message-error");
const feedbackStatus = document.getElementById("feedback-status");

// Возвращает подсказку для неверного имени.
function getFeedbackNameError() {
  const name = feedbackName.value.trim();
  if (name === "") {
    return "Введите имя.";
  } else if (name.length > 100) {
    return "Имя должно быть не длиннее 100 символов.";
  } else if (!/^\p{L}+(?:[ -]\p{L}+)*$/u.test(name)) {
    return "Используйте буквы, пробелы и дефисы между частями имени.";
  }
  return "";
}

// Возвращает подсказку для неверного адреса электронной почты.
function getFeedbackEmailError() {
  const email = feedbackEmail.value;
  if (email.trim() === "") {
    return "Введите e-mail.";
  } else if (email.length > 254) {
    return "E-mail должен быть не длиннее 254 символов.";
  } else if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    return "Введите e-mail в формате name@example.com без пробелов.";
  }
  return "";
}

// Форматирует введённые цифры номера телефона.
function formatFeedbackPhone(digits) {
  if (digits === "") return "";
  let formatted = "+" + digits.slice(0, 1);
  if (digits.length > 1) formatted += " (" + digits.slice(1, 4);
  if (digits.length > 4) formatted += ") " + digits.slice(4, 7);
  if (digits.length > 7) formatted += " " + digits.slice(7, 9);
  if (digits.length > 9) formatted += " " + digits.slice(9, 11);
  return formatted;
}

// Возвращает подсказку для неполного или неверного номера.
function getFeedbackPhoneError() {
  const digits = feedbackPhone.value.replace(/\D/g, "");
  if (digits !== "" && !/^7\d{10}$/.test(digits)) {
    return "Введите номер из 11 цифр, начиная с 7.";
  }
  return "";
}

// Возвращает подсказку для слишком длинного сообщения.
function getFeedbackMessageError() {
  if (feedbackMessage.value.length > 300) {
    return "Сообщение должно быть не длиннее 300 символов.";
  }
  return "";
}

// Убирает подсказку после исправления имени.
feedbackName.addEventListener("input", () => {
  if (feedbackNameError.textContent !== "" && getFeedbackNameError() === "") {
    feedbackNameError.textContent = "";
  }
});

// Убирает подсказку после исправления адреса электронной почты.
feedbackEmail.addEventListener("input", () => {
  if (feedbackEmailError.textContent !== "" && getFeedbackEmailError() === "") {
    feedbackEmailError.textContent = "";
  }
});

// Позволяет удалять цифры рядом с разделителями маски.
feedbackPhone.addEventListener("keydown", (event) => {
  const start = feedbackPhone.selectionStart;
  const end = feedbackPhone.selectionEnd;
  if (start !== end || (event.key !== "Backspace" && event.key !== "Delete")) return;
  if (event.key === "Backspace" && start > 0 && !/\d/.test(feedbackPhone.value[start - 1])) {
    let position = start - 1;
    while (position > 0 && !/\d/.test(feedbackPhone.value[position])) position--;
    if (/\d/.test(feedbackPhone.value[position])) feedbackPhone.setSelectionRange(position, start);
  } else if (event.key === "Delete" && start < feedbackPhone.value.length && !/\d/.test(feedbackPhone.value[start])) {
    let position = start;
    while (position < feedbackPhone.value.length && !/\d/.test(feedbackPhone.value[position])) position++;
    if (position < feedbackPhone.value.length) feedbackPhone.setSelectionRange(start, position + 1);
  }
});

// Применяет маску и убирает подсказку после исправления номера.
feedbackPhone.addEventListener("input", () => {
  const cursor = feedbackPhone.selectionStart;
  const digitsBeforeCursor = feedbackPhone.value.slice(0, cursor).replace(/\D/g, "").length;
  const digits = feedbackPhone.value.replace(/\D/g, "").slice(0, 11);
  feedbackPhone.value = formatFeedbackPhone(digits);
  let position = 0;
  let count = 0;
  while (position < feedbackPhone.value.length && count < digitsBeforeCursor) {
    if (/\d/.test(feedbackPhone.value[position])) count++;
    position++;
  }
  feedbackPhone.setSelectionRange(position, position);
  if (feedbackPhoneError.textContent !== "" && getFeedbackPhoneError() === "") {
    feedbackPhoneError.textContent = "";
  }
});

// Убирает подсказку после сокращения сообщения.
feedbackMessage.addEventListener("input", () => {
  if (feedbackMessageError.textContent !== "" && getFeedbackMessageError() === "") {
    feedbackMessageError.textContent = "";
  }
});

// Проверяет поля и показывает подтверждение при отправке формы.
document.getElementById("feedback-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const nameError = getFeedbackNameError();
  const emailError = getFeedbackEmailError();
  const phoneError = getFeedbackPhoneError();
  const messageError = getFeedbackMessageError();
  feedbackNameError.textContent = nameError;
  feedbackEmailError.textContent = emailError;
  feedbackPhoneError.textContent = phoneError;
  feedbackMessageError.textContent = messageError;
  if (nameError !== "" || emailError !== "" || phoneError !== "" || messageError !== "") {
    feedbackStatus.textContent = "";
    if (nameError !== "") {
      feedbackName.focus();
    } else if (emailError !== "") {
      feedbackEmail.focus();
    } else if (phoneError !== "") {
      feedbackPhone.focus();
    } else {
      feedbackMessage.focus();
    }
  } else {
    feedbackStatus.textContent = "Спасибо, сообщение получено";
    event.currentTarget.reset();
  }
});
