import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';

// Показывает поиск и выбор категории для списка трат.
export default function ExpenseFilter({ search, category, categories, onSearch, onCategory, onReset }) {
  return <section aria-labelledby="filter-title" className="grid gap-4 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-6">
    <h2 id="filter-title" className="m-0 text-title font-semibold">Поиск и фильтр</h2>
    <div className="grid gap-2"><Label htmlFor="expense-search">Поиск по комментарию</Label><Input id="expense-search" type="search" value={search} onChange={event => onSearch(event.target.value)} className="min-h-11 text-base" /></div>
    <div className="grid gap-2"><Label htmlFor="expense-category-filter">Категория</Label><select id="expense-category-filter" value={category} onChange={event => onCategory(event.target.value)} className="min-h-11 w-full rounded-md border border-outline bg-surface px-4 text-base text-on-surface"><option value="">Все категории</option>{categories.map(item => <option key={item} value={item}>{item}</option>)}</select></div>
    <Button type="button" variant="outline" onClick={onReset} className="min-h-11 w-fit px-6">Сбросить</Button>
  </section>;
}
