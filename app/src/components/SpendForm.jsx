import { useState } from 'react';
import { localDay, validDate } from '../App.jsx';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog.jsx';

// Проверяет сумму с учётом пробелов между тысячами.
function validAmount(value) {
  const raw = value.trim().replace(/[ \u00a0\u202f]/g, '');
  const amount = Number(raw);
  return /^\d+$/.test(raw) && !Number.isNaN(amount) && Number.isSafeInteger(amount) && amount > 0 && amount <= 10000000;
}

// Показывает окно добавления и проверяет поля траты.
export default function SpendForm({ onAdd, categories, disabled }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [date, setDate] = useState(() => localDay(new Date()));
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});

  // Проверяет поля и сохраняет корректную трату.
  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!validAmount(amount)) nextErrors.amount = 'Введите сумму в целых тенге, например 5 000';
    if (!categories.includes(category)) nextErrors.category = 'Выберите категорию';
    if (!validDate(date)) nextErrors.date = 'Выберите корректную дату';
    if (comment.length > 200) nextErrors.comment = 'Комментарий — не более 200 символов';
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      event.currentTarget.elements[firstError].focus();
    } else if (onAdd({ amount: Number(amount.trim().replace(/[ \u00a0\u202f]/g, '')), category, date, comment: comment.trim() })) {
      setAmount('');
      setComment('');
      setOpen(false);
    }
  }

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button className="min-h-11 min-w-11 px-6" disabled={disabled}>Добавить трату</Button></DialogTrigger>
    <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-32px)] overflow-y-auto rounded-md-lg bg-surface-container-lowest p-6 sm:max-w-lg">
      <DialogHeader><DialogTitle className="text-title font-semibold">Добавить трату</DialogTitle><DialogDescription>Заполните сумму, категорию и дату.</DialogDescription></DialogHeader>
      <form noValidate onSubmit={handleSubmit} className="grid gap-4">
        <div className="grid gap-2"><Label htmlFor="amount">Сумма, ₸</Label><Input id="amount" name="amount" type="text" inputMode="numeric" required value={amount} onChange={event => { setAmount(event.target.value); if (validAmount(event.target.value)) setErrors(previous => ({ ...previous, amount: '' })); }} aria-invalid={Boolean(errors.amount)} aria-describedby="amount-error" className="min-h-11 text-base" /><p id="amount-error" aria-live="polite" className="m-0 text-sm text-error">{errors.amount}</p></div>
        <div className="grid gap-2"><Label htmlFor="category">Категория</Label><select id="category" name="category" value={category} onChange={event => { setCategory(event.target.value); setErrors(previous => ({ ...previous, category: '' })); }} aria-invalid={Boolean(errors.category)} aria-describedby="category-error" className="min-h-11 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-4 text-base">{categories.map(item => <option key={item}>{item}</option>)}</select><p id="category-error" aria-live="polite" className="m-0 text-sm text-error">{errors.category}</p></div>
        <div className="grid gap-2"><Label htmlFor="date">Дата</Label><Input id="date" name="date" type="date" required value={date} onChange={event => { setDate(event.target.value); if (validDate(event.target.value)) setErrors(previous => ({ ...previous, date: '' })); }} aria-invalid={Boolean(errors.date)} aria-describedby="date-error" className="min-h-11 min-w-0 text-base" /><p id="date-error" aria-live="polite" className="m-0 text-sm text-error">{errors.date}</p></div>
        <div className="grid gap-2"><Label htmlFor="comment">Комментарий · необязательно</Label><textarea id="comment" name="comment" rows="2" value={comment} onChange={event => { setComment(event.target.value); if (event.target.value.length <= 200) setErrors(previous => ({ ...previous, comment: '' })); }} aria-invalid={Boolean(errors.comment)} aria-describedby="comment-error" className="min-h-11 w-full rounded-md border border-outline-variant px-4 py-2 text-base" /><p id="comment-error" aria-live="polite" className="m-0 text-sm text-error">{errors.comment}</p></div>
        <div className="flex flex-wrap gap-2"><Button type="submit" className="min-h-11 px-6">Добавить</Button><DialogClose asChild><Button type="button" variant="outline" className="min-h-11 px-6">Закрыть</Button></DialogClose></div>
      </form>
    </DialogContent>
  </Dialog>;
}
