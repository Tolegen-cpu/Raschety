"use strict";

(() => {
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
  let chartPeriod;
  let reportMonth;
  const money = value => `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} ₸`;
  const localDay = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
    const date = new Date(`${value}T12:00:00`);
    return Number.isFinite(date.getTime()) && localDay(date) === value;
  }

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

  function setError(input, message) {
    document.getElementById(`${input.id}-error`).textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }

  function resetChartPeriod() {
    const today = localDay(new Date());
    chartPeriod = { start: `${today.slice(0, 7)}-01`, end: today };
    chartStart.value = chartPeriod.start;
    chartEnd.value = chartPeriod.end;
    setError(chartStart, "");
    setError(chartEnd, "");
  }

  function resetReportMonth() {
    reportMonth = localDay(new Date()).slice(0, 7);
    reportMonthInput.value = reportMonth;
    setError(reportMonthInput, "");
  }

  function renderReport() {
    const total = expenses.filter(item => item.date.slice(0, 7) === reportMonth)
      .reduce((sum, item) => sum + BigInt(item.amount), 0n);
    document.getElementById("report-month-label").textContent =
      new Date(`${reportMonth}-01T12:00:00`).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    document.getElementById("report-total").textContent = money(total);
    document.getElementById("report-empty").hidden = total > 0n;
  }

  function selectReportMonth() {
    const value = reportMonthInput.value;
    const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith("0000");
    setError(reportMonthInput, valid ? "" : "Выберите месяц");
    if (!valid) return;
    reportMonth = value;
    renderReport();
  }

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
    const displayDate = value => value.split("-").reverse().join(".");
    document.getElementById("chart-period").textContent =
      `${displayDate(chartPeriod.start)} — ${displayDate(chartPeriod.end)}`;
    document.getElementById("chart-total").textContent = money(total);
    document.getElementById("chart-empty").hidden = days.size > 0;
    const fragment = document.createDocumentFragment();
    for (const [day, amount] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
      const row = document.createElement("li");
      row.className = "chart-row";
      const label = document.createElement("div");
      label.className = "chart-label";
      const date = document.createElement("time");
      date.dateTime = day;
      date.textContent = displayDate(day);
      const sum = document.createElement("strong");
      sum.textContent = money(amount);
      label.append(date, sum);
      const track = document.createElement("div");
      track.className = "chart-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("div");
      fill.className = "chart-fill";
      // Scale with integers before converting a bounded percentage to Number.
      fill.style.width = `${Number(amount * 10000n / maximum) / 100}%`;
      track.append(fill);
      row.append(label, track);
      fragment.append(row);
    }
    document.getElementById("chart-bars").replaceChildren(fragment);
  }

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
      row.className = "card expense";
      const category = document.createElement("span");
      category.className = "expense-category";
      category.textContent = item.category;
      const amount = document.createElement("span");
      amount.className = "expense-amount";
      amount.textContent = money(item.amount);
      const date = document.createElement("time");
      date.className = "expense-date";
      date.dateTime = item.date;
      date.textContent = new Date(`${item.date}T12:00:00`).toLocaleDateString("ru-RU");
      row.append(category, amount, date);
      if (item.comment) {
        const comment = document.createElement("p");
        comment.className = "expense-comment";
        comment.textContent = item.comment;
        row.append(comment);
      }
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    renderReport();
    renderChart();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const rawAmount = amountInput.value.trim().replace(/[ \u00a0\u202f]/g, "");
    const amount = Number(rawAmount);
    const amountError = !/^\d+$/.test(rawAmount) || !Number.isSafeInteger(amount) || amount <= 0;
    const dateError = !validDate(dateInput.value);
    const categoryError = !categories.includes(categoryInput.value);
    setError(amountInput, amountError ? "Введите положительную сумму в целых тенге, например 5 000." : "");
    setError(categoryInput, categoryError ? "Выберите категорию из списка." : "");
    setError(dateInput, dateError ? "Укажите корректную дату." : "");
    if (amountError || categoryError || dateError) {
      (amountError ? amountInput : categoryError ? categoryInput : dateInput).focus();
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
  resetFilters.addEventListener("click", () => {
    searchInput.value = "";
    filterCategory.value = "";
    render();
  });

  // Explicitly reset transient filters, including browser-restored field values.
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
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  setInterval(render, 60000);
})();
