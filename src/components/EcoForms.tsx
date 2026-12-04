"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, loginStaff, submitApplication, type Feedback } from "@/app/admin/actions";

export function FeedbackMessage({ value }: { value: Feedback }) {
  return <div aria-live="polite">{value.error && <p className="ea-feedback">{value.error}</p>}{value.success && <p className="ea-feedback-ok">{value.success}</p>}</div>;
}

export function LoginForm({ staff = false }: { staff?: boolean }) {
  const [status, action, pending] = useActionState(staff ? loginStaff : login, {});
  return <form className="ea-form" action={action}>
    <label>Email<input type="email" name="email" autoComplete="username" required maxLength={254} /></label>
    <label>Пароль<input type="password" name="password" autoComplete="current-password" required maxLength={200} /></label>
    <button className="ea-btn" disabled={pending}>{pending ? "Входим…" : "Войти"}</button><FeedbackMessage value={status} />
  </form>;
}

export function ApplicationForm() {
  const [status, action, pending] = useActionState(submitApplication, {});
  if (status.success) return <FeedbackMessage value={status} />;
  return <form className="ea-form" action={action}>
    <label>Тема<select name="category"><option>Подключение отряда</option><option>Сотрудничество</option></select></label>
    <div className="ea-form-grid"><label>Название команды или организации<input name="title" required maxLength={150} /></label>
    <label>Муниципальное образование<input name="territory" required maxLength={400} /></label></div>
    <label>Email для ответа<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
    <label>Расскажите о команде или предложении<textarea name="description" rows={5} required maxLength={3500} /></label>
    <label hidden style={{ display: "none" }}>Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label>
    <label className="ea-checkbox"><input type="checkbox" name="consent" required /><span>Я ознакомился с <Link className="ea-arrow-link" href="/privacy">информацией об обработке данных</Link> и согласен на обработку данных для рассмотрения заявки.</span></label>
    <button className="ea-btn" disabled={pending}>{pending ? "Отправляем…" : "Отправить заявку ↗"}</button><FeedbackMessage value={status} />
  </form>;
}

