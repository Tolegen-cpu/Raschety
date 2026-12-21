import { useRef, useState } from 'react';
import { Button } from './ui/button.jsx';
import { Input } from './ui/input.jsx';
import { Label } from './ui/label.jsx';

const empty = { name: '', email: '', phone: '', message: '' };
const fields = [{ name: 'name', label: 'Имя', type: 'text' }, { name: 'email', label: 'E-mail', type: 'email' }, { name: 'phone', label: 'Номер', type: 'tel' }, { name: 'message', label: 'Сообщение' }];

// Форматирует цифры номера телефона.
function formatPhone(digits) {
  if (!digits) return '';
  let result = `+${digits.slice(0, 1)}`;
  if (digits.length > 1) result += ` (${digits.slice(1, 4)}`;
  if (digits.length > 4) result += `) ${digits.slice(4, 7)}`;
  if (digits.length > 7) result += ` ${digits.slice(7, 9)}`;
  if (digits.length > 9) result += ` ${digits.slice(9, 11)}`;
  return result;
}

// Возвращает подсказки для неверных полей.
function validate(values) {
  const name = values.name.trim();
  const digits = values.phone.replace(/\D/g, '');
  return {
    name: !name ? 'Введите имя.' : name.length > 100 ? 'Имя должно быть не длиннее 100 символов.' : !/^\p{L}+(?:[ -]\p{L}+)*$/u.test(name) ? 'Используйте буквы, пробелы и дефисы между частями имени.' : '',
    email: !values.email.trim() ? 'Введите e-mail.' : values.email.length > 254 ? 'E-mail должен быть не длиннее 254 символов.' : !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(values.email) ? 'Введите e-mail в формате name@example.com без пробелов.' : '',
    phone: digits && !/^7\d{10}$/.test(digits) ? 'Введите номер из 11 цифр, начиная с 7.' : '',
    message: values.message.length > 300 ? 'Сообщение должно быть не длиннее 300 символов.' : '',
  };
}

// Показывает форму обратной связи и проверяет её поля.
export default function FeedbackForm() {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');
  const refs = useRef({});

  // Обновляет поле и убирает исправленную подсказку.
  function changeField(name, value) {
    const next = { ...values, [name]: value };
    setValues(next);
    if (errors[name] && !validate(next)[name]) setErrors(previous => ({ ...previous, [name]: '' }));
  }

  // Сохраняет положение курсора при изменении номера.
  function changePhone(event) {
    const input = event.target;
    const count = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
    const formatted = formatPhone(input.value.replace(/\D/g, '').slice(0, 11));
    changeField('phone', formatted);
    let position = 0;
    let found = 0;
    while (position < formatted.length && found < count) {
      if (/\d/.test(formatted[position])) found += 1;
      position += 1;
    }
    requestAnimationFrame(() => input.setSelectionRange(position, position));
  }

  // Позволяет удалять цифры рядом с разделителями номера.
  function phoneKeyDown(event) {
    const input = event.currentTarget;
    const start = input.selectionStart;
    if (start !== input.selectionEnd) return;
    if (event.key === 'Backspace' && start > 0 && !/\d/.test(input.value[start - 1])) {
      let position = start - 1;
      while (position > 0 && !/\d/.test(input.value[position])) position -= 1;
      if (/\d/.test(input.value[position])) input.setSelectionRange(position, start);
    } else if (event.key === 'Delete' && start < input.value.length && !/\d/.test(input.value[start])) {
      let position = start;
      while (position < input.value.length && !/\d/.test(input.value[position])) position += 1;
      if (position < input.value.length) input.setSelectionRange(start, position + 1);
    }
  }

  // Проверяет форму и показывает подтверждение.
  function submit(event) {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    const first = fields.find(field => nextErrors[field.name]);
    if (first) {
      setStatus('');
      refs.current[first.name]?.focus();
    } else {
      setValues(empty);
      setStatus('Спасибо, сообщение получено');
    }
  }

  return <section className="min-w-0 rounded-md-lg border border-outline-variant bg-surface-container-lowest p-4 shadow-level-1 sm:p-6" aria-labelledby="feedback-title">
    <h2 id="feedback-title" className="mb-4 text-title font-semibold">Обратная связь</h2>
    <form noValidate onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map(field => <div key={field.name} className={`min-w-0 ${field.name === 'message' ? 'sm:col-span-2' : ''}`}>
          <Label htmlFor={`feedback-${field.name}`} className="mb-2">{field.label}</Label>
          {field.name === 'message' ? <textarea id="feedback-message" ref={element => { refs.current.message = element; }} value={values.message} onChange={event => changeField('message', event.target.value)} maxLength={300} rows={3} aria-describedby="feedback-message-error" aria-invalid={Boolean(errors.message)} className="min-h-11 w-full min-w-0 resize-y rounded-md border border-input bg-transparent px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-primary" /> : <Input id={`feedback-${field.name}`} ref={element => { refs.current[field.name] = element; }} type={field.type} value={values[field.name]} onChange={field.name === 'phone' ? changePhone : event => changeField(field.name, event.target.value)} onKeyDown={field.name === 'phone' ? phoneKeyDown : undefined} inputMode={field.name === 'phone' ? 'numeric' : undefined} required={field.name === 'name' || field.name === 'email'} aria-describedby={`feedback-${field.name}-error`} aria-invalid={Boolean(errors[field.name])} className="min-h-11 w-full min-w-0 text-base" />}
          <p id={`feedback-${field.name}-error`} aria-live="polite" className="mt-2 text-body-small text-error empty:hidden">{errors[field.name]}</p>
        </div>)}
      </div>
      <Button type="submit" className="mt-4 min-h-11 w-full sm:w-auto">Отправить</Button>
    </form>
    <p role="status" className="mt-4 text-body-small empty:hidden">{status}</p>
  </section>;
}
