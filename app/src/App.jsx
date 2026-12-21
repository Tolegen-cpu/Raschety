import { useState } from 'react';
import SpendCard from './components/SpendCard.jsx';
import SpendForm from './components/SpendForm.jsx';
import MonthlyLimit from './components/MonthlyLimit.jsx';
import ExpenseReports from './components/ExpenseReports.jsx';
import ExpenseFilter from './components/ExpenseFilter.jsx';
import FeedbackForm from './components/FeedbackForm.jsx';
import { Button } from './components/ui/button.jsx';

const storageKey = 'react-personal-expenses-v1';
const categories = ['Еда', 'Транспорт', 'Дом', 'Другое'];
const tips = ['Записывайте траты каждый день.', 'Проверяйте расходы по категориям.', 'Задайте лимит на месяц.', 'Сравнивайте расходы разных месяцев.', 'Не забывайте записывать мелкие покупки.'];

// Возвращает местную дату в формате поля даты.
export function localDay(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Проверяет дату и её календарное значение.
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && localDay(date) === value;
}

// Форматирует целую сумму в тенге.
export function money(value) {
  return `${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

// Читает и проверяет сохранённые траты.
function readExpenses() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) return { expenses: [], readable: true };
    const expenses = JSON.parse(saved);
    if (!Array.isArray(expenses) || !expenses.every(item => item && Number.isSafeInteger(item.amount) && item.amount > 0 && categories.includes(item.category) && validDate(item.date) && typeof item.comment === 'string')) throw new Error('Invalid data');
    return { expenses, readable: true };
  } catch {
    return { expenses: [], readable: false };
  }
}

// Показывает приветствие, итог и сохранённые траты.
export default function App() {
  const [initial] = useState(readExpenses);
  const [expenses, setExpenses] = useState(initial.expenses);
  const [storageError, setStorageError] = useState(initial.readable ? '' : 'Не удалось прочитать сохранённые траты. Проверьте доступ к хранилищу и обновите страницу.');
  const [tipIndex, setTipIndex] = useState(() => Math.floor(Math.random() * tips.length));
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  const month = localDay(now).slice(0, 7);
  const total = expenses.filter(item => item.date.slice(0, 7) === month).reduce((sum, item) => sum + BigInt(item.amount), 0n);
  const filtered = expenses.filter(item => (!category || item.category === category) && item.comment.toLocaleLowerCase('ru-RU').includes(search.trim().toLocaleLowerCase('ru-RU')));
  const ordered = filtered.map((item, index) => ({ item, index })).sort((first, second) => second.item.date.localeCompare(first.item.date) || first.index - second.index);
  const filtering = Boolean(search.trim() || category);
  const filteredTotal = filtered.reduce((sum, item) => sum + BigInt(item.amount), 0n);

  // Сохраняет новую трату до обновления экрана.
  function addExpense(expense) {
    if (!initial.readable) return false;
    const next = [expense, ...expenses];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setExpenses(next);
      setStorageError('');
      return true;
    } catch {
      setStorageError('Не удалось сохранить трату. Проверьте доступ к хранилищу браузера.');
      return false;
    }
  }

  return <div className="min-h-screen bg-surface font-body text-on-surface">
    <header className="mx-auto w-[min(100%_-_32px,960px)] pt-8">
      <h1 className="m-0 text-headline font-bold text-primary">Учёт расходов</h1>
      <p className="mt-4 mb-2 text-title font-semibold">{greeting}</p>
      <p className="my-2">{tips[tipIndex]}</p>
      <Button variant="outline" className="min-h-11 min-w-11" onClick={() => setTipIndex((tipIndex + 1) % tips.length)}>Другой совет</Button>
    </header>
    <main className="mx-auto grid w-[min(100%_-_32px,960px)] gap-6 py-8">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md-lg bg-primary-container p-6 text-on-surface" aria-labelledby="summary-title">
        <div><h2 id="summary-title" className="m-0 text-title font-semibold">За текущий месяц</h2><p className="mt-2 mb-0">{now.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</p></div>
        <strong className="text-2xl [overflow-wrap:anywhere]" aria-live="polite">{initial.readable ? money(total) : 'Недоступно'}</strong>
      </section>
      <MonthlyLimit expenses={expenses} categories={categories} readable={initial.readable} month={month} />
      <ExpenseReports expenses={expenses} readable={initial.readable} />
      <section aria-labelledby="add-title"><h2 id="add-title" className="mb-4 text-title font-semibold">Добавить трату</h2><SpendForm onAdd={addExpense} categories={categories} disabled={!initial.readable} /></section>
      {storageError && <p role="alert" className="m-0 text-error">{storageError}</p>}
      <ExpenseFilter search={search} category={category} categories={categories} onSearch={setSearch} onCategory={setCategory} onReset={() => { setSearch(''); setCategory(''); }} />
      <section aria-labelledby="list-title"><h2 id="list-title" className="mb-4 text-title font-semibold">Все траты</h2>
        {initial.readable && filtering && <p aria-live="polite">Найдено: {ordered.length}. Итого по фильтру: <strong>{money(filteredTotal)}</strong></p>}
        {initial.readable && ordered.length === 0 && <p className="rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6 text-on-surface-variant">{filtering ? 'Ничего не найдено' : 'Пока нет трат'}</p>}
        <ul className="m-0 grid list-none gap-4 p-0">{ordered.map(({ item, index }) => <li key={index}><SpendCard {...item} /></li>)}</ul>
      </section>
      <FeedbackForm />
    </main>
  </div>;
}
