import { money } from '../App.jsx';
import { Card, CardContent } from './ui/card.jsx';

// Показывает категорию, сумму, дату и комментарий траты.
export default function SpendCard({ category, amount, date, comment }) {
  return <Card className="min-w-0 rounded-md-lg border border-outline-variant bg-surface-container-lowest shadow-level-1"><CardContent className="[overflow-wrap:anywhere]">
    <div className="flex flex-wrap justify-between gap-2"><strong>{category}</strong><strong>{money(amount)}</strong></div>
    <p className="mt-2 mb-0 text-body-small text-on-surface-variant"><time dateTime={date}>{new Date(`${date}T12:00:00`).toLocaleDateString('ru-RU')}</time></p>
    {comment && <p className="mt-2 mb-0 whitespace-pre-wrap">{comment}</p>}
  </CardContent></Card>;
}
