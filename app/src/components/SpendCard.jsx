import React from 'react';

// Показывает категорию, сумму, дату и непустой комментарий траты.
export default function SpendCard({ category, amount, date, comment, onDelete }) {
  const formattedAmount = Number.isFinite(amount) ? Math.round(amount).toLocaleString('ru-RU') : '0';

  return (
    <article className="min-w-0 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6 shadow-level-1 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-title font-semibold">{category}</h2>
        <p className="m-0 text-title font-bold text-primary">{formattedAmount} ₸</p>
      </div>
      <p className="mb-0 mt-2 text-body-small text-on-surface-variant"><time dateTime={date}>{date}</time></p>
      {comment && comment.trim() && <p className="mb-0 mt-2 text-body">{comment}</p>}
      <button type="button" className="mt-4 min-h-11 rounded-md border border-outline-variant px-4" onClick={onDelete}>Удалить</button>
    </article>
  );
}
