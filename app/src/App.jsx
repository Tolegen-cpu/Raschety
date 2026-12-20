import React, { useState } from 'react';
import SpendCard from './components/SpendCard.jsx';
import SpendForm from './components/SpendForm.jsx';
import './App.css';

const initialSpends = [
  { id: 1, category: 'Еда', amount: 5000, date: '2026-12-15', comment: 'Продукты' },
  { id: 2, category: 'Такси', amount: 2500, date: '2026-12-16', comment: '' },
  { id: 3, category: 'Кафе', amount: 12000, date: '2026-12-17', comment: 'Обед' },
];

// Показывает примеры трат.
export default function App() {
  const [showSpends, setShowSpends] = useState(true);
  const [spends, setSpends] = useState(initialSpends);
  const total = spends.reduce((sum, spend) => sum + spend.amount, 0);

  // Добавляет трату в список.
  function addSpend(spend) {
    setSpends((previousSpends) => [...previousSpends, { ...spend, id: crypto.randomUUID() }]);
  }

  // Удаляет выбранную трату из списка.
  function deleteSpend(id) {
    setSpends((previousSpends) => previousSpends.filter((spend) => spend.id !== id));
  }

  return (
    <main className="mx-auto w-[min(100%_-_32px,760px)] py-8 font-body text-on-surface">
      <h1 className="mb-8 text-headline font-bold text-primary">Учёт расходов на React</h1>
      <SpendForm onAdd={addSpend} />
      <section aria-label="Список трат">
        <p className="text-title font-bold">Итого: {total.toLocaleString('ru-RU')} ₸</p>
        <button type="button" className="mb-4 min-h-11" onClick={() => setShowSpends(!showSpends)}>
          {showSpends ? 'Скрыть траты' : 'Показать траты'}
        </button>
        {showSpends && <ul className="m-0 grid list-none gap-4 p-0">
          {spends.map((spend) => (
            <li key={spend.id}>
              <SpendCard category={spend.category} amount={spend.amount} date={spend.date} comment={spend.comment} onDelete={() => deleteSpend(spend.id)} />
            </li>
          ))}
        </ul>}
      </section>
    </main>
  );
}
