"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { changeMember, register, renameUnit, updateProfile } from "@/app/account/actions";
import { FeedbackMessage } from "./EcoForms";

export function submitForm(action: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => action(form));
  };
}

export function RegisterForm({ units, vkEnabled }: { units: { id: string; title: string; territory?: string }[]; vkEnabled: boolean }) {
  const [state, action, pending] = useActionState(register, {});
  const [unit, setUnit] = useState("");
  return <form className="ea-form" action={action} onSubmit={submitForm(action)}>
    <label>Экоотряд<select name="unit" value={unit} onChange={(event) => setUnit(event.target.value)} required>
      <option value="">Выберите экоотряд</option>
      {units.map((item) => <option key={item.id} value={item.id}>{item.title}{item.territory && " · " + item.territory}</option>)}
    </select></label>
    {vkEnabled && <div>
      {unit ? <a className="ea-btn ea-btn-line" href={"/api/auth/vk/start?unit=" + encodeURIComponent(unit)}>Зарегистрироваться через VK ID</a> :
        <button type="button" className="ea-btn ea-btn-line" disabled>Зарегистрироваться через VK ID</button>}
      <p>VK ID передаст имя, фамилию, аватар, идентификатор профиля и email, если он доступен. <Link className="ea-arrow-link" href="/privacy">Конфиденциальность</Link></p>
    </div>}
    <div className="ea-form-grid">
      <label>Имя<input name="givenName" required autoComplete="given-name" maxLength={80} /></label>
      <label>Фамилия<input name="familyName" required autoComplete="family-name" maxLength={80} /></label>
    </div>
    <label>Email<input name="email" type="email" required autoComplete="email" maxLength={254} /></label>
    <label>Пароль<input name="password" type="password" minLength={12} maxLength={200} required autoComplete="new-password" /><small>Не менее 12 символов</small></label>
    <label className="ea-checkbox"><input name="visible" type="checkbox" /><span>Показывать мои имя и аватар в составе отряда</span></label>
    <label className="ea-checkbox"><input name="consent" type="checkbox" required /><span>Согласен на обработку данных для учётной записи. <Link className="ea-arrow-link" href="/privacy">Конфиденциальность</Link></span></label>
    <button className="ea-btn" disabled={pending}>{pending ? "Создаём профиль…" : "Зарегистрироваться"}</button>
    <FeedbackMessage value={state} />
  </form>;
}

export function ProfileForm({ givenName, familyName, visible, hasAvatar }: { givenName: string; familyName: string; visible: boolean; hasAvatar: boolean }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  return <form className="ea-form" action={action} onSubmit={submitForm(action)}>
    <div className="ea-form-grid">
      <label>Имя<input name="givenName" defaultValue={givenName} required maxLength={80} autoComplete="given-name" /></label>
      <label>Фамилия<input name="familyName" defaultValue={familyName} required maxLength={80} autoComplete="family-name" /></label>
    </div>
    <label>Аватар<input name="avatar" type="file" accept="image/png,image/jpeg,image/webp" /><small>JPEG, PNG или WebP до 2 МБ</small></label>
    {hasAvatar && <label className="ea-checkbox"><input type="checkbox" name="removeAvatar" />Удалить загруженный аватар</label>}
    <label className="ea-checkbox"><input type="checkbox" name="visible" defaultChecked={visible} />Показывать имя, аватар и привязанную страницу VK в составе отряда</label>
    <button className="ea-btn" disabled={pending}>Сохранить профиль</button>
    <FeedbackMessage value={state} />
  </form>;
}

export function RenameUnitForm({ title }: { title: string }) {
  const [state, action, pending] = useActionState(renameUnit, {});
  return <form className="ea-form" action={action} onSubmit={submitForm(action)}>
    <label>Название отряда<input name="title" defaultValue={title} required maxLength={150} /></label>
    <button className="ea-btn ea-btn-line" disabled={pending}>Сохранить название</button><FeedbackMessage value={state} />
  </form>;
}

export function MemberForm({ id, label }: { id?: string; label?: string }) {
  const [state, action, pending] = useActionState(changeMember, {});
  return <form className="ea-form" action={action} onSubmit={(event) => {
    if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "remove" && !window.confirm("Исключить участника из отряда?")) {
      event.preventDefault();
      return;
    }
    submitForm(action)(event);
  }}>
    {id ? <input type="hidden" name="id" value={id} /> : <label>Email или код профиля участника<input name="email" maxLength={254} required /></label>}
    <label>Обязанности в отряде<input name="label" placeholder="Например, мониторинг реки" maxLength={80} defaultValue={label} /></label>
    <div className="ea-actions">
      <button className="ea-btn ea-btn-line" name="intent" value={id ? "edit" : "add"} disabled={pending}>{id ? "Сохранить" : "Добавить участника"}</button>
      {id && <button className="ea-btn ea-btn-line" name="intent" value="remove" disabled={pending}>Исключить из отряда</button>}
    </div>
    <FeedbackMessage value={state} />
  </form>;
}
