import { useState } from 'react';
import { localDay, money } from '../App.jsx';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';

const storageKey = 'react-personal-monthly-limits-v1';

// Читает сохранённые лимиты.
function readLimits() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) return { limits: {}, readable: true };
    const limits = JSON.parse(saved);
    if (!limits || typeof limits !== 'object' || Array.isArray(limits) || !Object.entries(limits).every(([month, amount]) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith('0000') && Number.isSafeInteger(amount) && amount > 0)) throw new Error('Invalid limits');
    return { limits, readable: true };
  } catch { return { limits: {}, readable: false }; }
}

// Показывает лимит и график расходов за месяц.
export default function MonthlyLimit({ expenses, categories, readable, month }) {
  const [initial] = useState(readLimits);
  const [limits, setLimits] = useState(initial.limits);
  const [draft, setDraft] = useState(() => ({ month, value: initial.limits[month] ? String(initial.limits[month]) : '' }));
  const [error, setError] = useState('');
  const [status, setStatus] = useState(initial.readable ? '' : 'Не удалось прочитать лимиты. Проверьте хранилище и обновите страницу.');
  const value = draft.month === month ? draft.value : (limits[month] ? String(limits[month]) : '');
  const totals = categories.map(category => ({ category, amount: expenses.filter(item => item.category === category && item.date.slice(0, 7) === month).reduce((sum, item) => sum + BigInt(item.amount), 0n) }));
  const total = totals.reduce((sum, item) => sum + item.amount, 0n);
  const maximum = totals.reduce((max, item) => item.amount > max ? item.amount : max, 0n);
  const limit = limits[month];
  const remaining = readable && initial.readable && limit ? BigInt(limit) - total : null;

  // Проверяет и сохраняет лимит текущего месяца.
  function handleSubmit(event) {
    event.preventDefault();
    if (localDay(new Date()).slice(0, 7) !== month) { setStatus('Месяц изменился. Обновите страницу и введите лимит заново.'); return; }
    const raw = value.trim().replace(/[ \u00a0\u202f]/g, '');
    const amount = Number(raw);
    if (!/^\d+$/.test(raw) || Number.isNaN(amount) || !Number.isSafeInteger(amount) || amount <= 0) {
      setError('Введите положительную сумму в целых тенге, например 80 000.');
      setStatus('');
      event.currentTarget.elements.monthlyLimit.focus();
      return;
    }
    const next = { ...limits, [month]: amount };
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setLimits(next); setError(''); setStatus('Лимит сохранён'); }
    catch { setStatus('Не удалось сохранить лимит. Проверьте доступ к хранилищу браузера.'); }
  }

  return <section aria-labelledby="limit-title" className="grid gap-4 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6">
    <h2 id="limit-title" className="m-0 text-title font-semibold">Лимит месяца</h2>
    <form noValidate onSubmit={handleSubmit} className="grid gap-2">
      <Label htmlFor="monthly-limit">Лимит, ₸</Label>
      <Input id="monthly-limit" name="monthlyLimit" type="text" inputMode="numeric" value={value} disabled={!initial.readable} onChange={event => { setDraft({ month, value: event.target.value }); setError(''); }} aria-invalid={Boolean(error)} aria-describedby="monthly-limit-error" className="min-h-11 text-base" />
      <p id="monthly-limit-error" className="m-0 text-sm text-error" aria-live="polite">{error}</p>
      <Button type="submit" disabled={!initial.readable} className="min-h-11 w-fit px-6">Сохранить лимит</Button>
    </form>
    <p role="status" className="m-0 [overflow-wrap:anywhere]">{status}</p>
    <dl className="m-0 grid gap-2 [overflow-wrap:anywhere]"><div><dt className="inline">Лимит: </dt><dd className="inline font-semibold">{!initial.readable ? 'Недоступен' : limit ? money(limit) : 'Не задан'}</dd></div><div><dt className="inline">Потрачено: </dt><dd className="inline font-semibold">{readable ? money(total) : 'Недоступно'}</dd></div><div><dt className="inline">Остаток: </dt><dd className="inline font-semibold">{remaining === null ? '—' : money(remaining)}</dd></div></dl>
    {remaining !== null && remaining < 0n && <p className="m-0 font-semibold text-error">Перерасход: {money(-remaining)}</p>}
    {!readable && <p className="m-0 text-error">Расчёт недоступен: не удалось прочитать траты.</p>}
    {readable && <div><h3 className="mb-4 text-title font-semibold">Расходы по категориям</h3>{maximum === 0n && <p>За этот месяц трат пока нет.</p>}<ul className="m-0 grid list-none gap-4 p-0">{totals.map(({ category, amount }) => <li key={category} className="min-w-0"><div className="mb-2 flex flex-wrap justify-between gap-2"><span>{category}</span><strong className="[overflow-wrap:anywhere]">{money(amount)}</strong></div><div aria-hidden="true" className="h-4 overflow-hidden rounded-md bg-surface"><div className="h-full rounded-md bg-primary" style={{ width: maximum > 0n ? `${Number(amount * 10000n / maximum) / 100}%` : '0%' }} /></div></li>)}</ul></div>}
  </section>;
}
