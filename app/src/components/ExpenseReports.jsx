import { useState } from 'react';
import { localDay, money, validDate } from '../App.jsx';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';

// Преобразует дату в привычный формат.
function displayDate(value) {
  return value.split('-').reverse().join('.');
}

// Показывает месячный итог и график расходов за выбранные даты.
export default function ExpenseReports({ expenses, readable }) {
  const [today] = useState(() => localDay(new Date()));
  const [monthInput, setMonthInput] = useState(today.slice(0, 7));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [start, setStart] = useState(`${today.slice(0, 7)}-01`);
  const [end, setEnd] = useState(today);
  const [period, setPeriod] = useState(() => ({ start: `${today.slice(0, 7)}-01`, end: today }));
  const [error, setError] = useState({});
  const monthly = expenses.filter(item => item.date.slice(0, 7) === month).reduce((sum, item) => sum + BigInt(item.amount), 0n);
  const days = expenses.filter(item => item.date >= period.start && item.date <= period.end).reduce((result, item) => ({ ...result, [item.date]: (result[item.date] || 0n) + BigInt(item.amount) }), {});
  const entries = Object.entries(days).sort(([first], [second]) => first.localeCompare(second));
  const total = entries.reduce((sum, [, amount]) => sum + amount, 0n);
  const maximum = entries.reduce((max, [, amount]) => amount > max ? amount : max, 0n);
  const monthValid = /^\d{4}-(0[1-9]|1[0-2])$/.test(monthInput) && !monthInput.startsWith('0000');

  // Проверяет выбранные даты и применяет период графика.
  function handlePeriod(event) {
    event.preventDefault();
    if (!validDate(start)) { setError({ start: 'Укажите корректную дату' }); event.currentTarget.elements.start.focus(); }
    else if (!validDate(end)) { setError({ end: 'Укажите корректную дату' }); event.currentTarget.elements.end.focus(); }
    else if (start > end) { setError({ start: 'Начальная дата должна быть не позже конечной' }); event.currentTarget.elements.start.focus(); }
    else { setError({}); setPeriod({ start, end }); }
  }

  return <>
    <section aria-labelledby="report-title" className="grid gap-4 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6">
      <h2 id="report-title" className="m-0 text-title font-semibold">Отчёт за месяц</h2>
      <div className="grid gap-2"><Label htmlFor="report-month">Месяц</Label><Input id="report-month" type="month" value={monthInput} onChange={event => { const value = event.target.value; setMonthInput(value); if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith('0000')) setMonth(value); }} aria-invalid={!monthValid} aria-describedby="report-month-error" className="min-h-11 text-base" /><p id="report-month-error" className="m-0 text-error" aria-live="polite">{monthValid ? '' : 'Выберите месяц'}</p></div>
      <p className="m-0 [overflow-wrap:anywhere]">{new Date(`${month}-01T12:00:00`).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}: <strong>{readable ? money(monthly) : 'Недоступно'}</strong></p>
      {readable && monthly === 0n && <p className="m-0">За этот месяц нет трат</p>}
    </section>
    <section aria-labelledby="chart-title" className="grid gap-4 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6">
      <h2 id="chart-title" className="m-0 text-title font-semibold">График расходов</h2><p className="m-0 text-on-surface-variant">Все категории, независимо от поиска</p>
      <form noValidate onSubmit={handlePeriod} className="grid gap-4 sm:grid-cols-2">
        <div className="grid min-w-0 gap-2"><Label htmlFor="chart-start">С даты</Label><Input id="chart-start" name="start" type="date" value={start} onChange={event => setStart(event.target.value)} aria-invalid={Boolean(error.start)} aria-describedby="chart-start-error" className="min-h-11 min-w-0 text-base" /><p id="chart-start-error" className="m-0 text-error" aria-live="polite">{error.start || ''}</p></div>
        <div className="grid min-w-0 gap-2"><Label htmlFor="chart-end">По дату</Label><Input id="chart-end" name="end" type="date" value={end} onChange={event => setEnd(event.target.value)} aria-invalid={Boolean(error.end)} aria-describedby="chart-end-error" className="min-h-11 min-w-0 text-base" /><p id="chart-end-error" className="m-0 text-error" aria-live="polite">{error.end || ''}</p></div>
        <Button type="submit" className="min-h-11 w-fit px-6">Показать</Button>
      </form>
      <p className="m-0 [overflow-wrap:anywhere]">{displayDate(period.start)} — {displayDate(period.end)}. Итого за период: <strong>{readable ? money(total) : 'Недоступно'}</strong></p>
      {readable && (entries.length === 0 ? <p className="m-0">За этот период нет трат</p> : <ul className="m-0 grid list-none gap-4 p-0">{entries.map(([date, amount]) => <li key={date} className="min-w-0"><div className="mb-2 flex flex-wrap justify-between gap-2"><time dateTime={date}>{displayDate(date)}</time><strong className="[overflow-wrap:anywhere]">{money(amount)}</strong></div><div aria-hidden="true" className="h-4 overflow-hidden rounded-md bg-surface"><div className="h-full rounded-md bg-primary" style={{ width: `${Number(amount * 10000n / maximum) / 100}%` }} /></div></li>)}</ul>)}
      <p className="m-0 text-on-surface-variant">Показаны дни с расходами</p>
    </section>
  </>;
}
