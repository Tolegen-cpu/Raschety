import React, { useState } from 'react';

// Показывает форму и добавляет проверенную трату.
export default function SpendForm({ onAdd }) {
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});

  // Проверяет поля и передаёт новую трату родительскому компоненту.
  function handleSubmit(event) {
    event.preventDefault();
    const trimmedCategory = category.trim();
    const numberAmount = Number(amount);
    const nextErrors = {};
    if (!trimmedCategory) nextErrors.category = 'Введите категорию';
    if (!amount.trim() || Number.isNaN(numberAmount) || !Number.isSafeInteger(numberAmount) || numberAmount <= 0) {
      nextErrors.amount = 'Введите целую сумму больше нуля';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      event.currentTarget.elements[nextErrors.category ? 'category' : 'amount'].focus();
      return;
    }
    const today = new Date();
    const date = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
    onAdd({ category: trimmedCategory, amount: numberAmount, comment: comment.trim(), date });
    setCategory('');
    setAmount('');
    setComment('');
  }

  return (
    <section className="mb-6 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-level-1">
      <h2 className="mt-0 text-title font-semibold">Добавить трату</h2>
      <form noValidate onSubmit={handleSubmit} className="grid gap-4">
        <label className="grid gap-2">Категория
          <input name="category" type="text" value={category} onChange={(event) => setCategory(event.target.value)} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'category-error' : undefined} className="min-h-11 min-w-0 rounded-md border border-outline-variant px-4" />
          {errors.category && <span id="category-error" role="alert">{errors.category}</span>}
        </label>
        <label className="grid gap-2">Сумма
          <input name="amount" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? 'amount-error' : undefined} className="min-h-11 min-w-0 rounded-md border border-outline-variant px-4" />
          {errors.amount && <span id="amount-error" role="alert">{errors.amount}</span>}
        </label>
        <label className="grid gap-2">Комментарий (необязательно)
          <input name="comment" type="text" value={comment} onChange={(event) => setComment(event.target.value)} className="min-h-11 min-w-0 rounded-md border border-outline-variant px-4" />
        </label>
        <button type="submit" className="min-h-11 rounded-md border border-outline-variant px-4">Добавить</button>
      </form>
    </section>
  );
}
