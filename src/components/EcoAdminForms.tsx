"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { moderate, updateAccount, updateEntry } from "@/app/admin/actions";
import { directions, eventStates, isStaff, materialCategories, roleNames, roles, unitStates, type Collection, type Entry, type RecordData, type Role } from "@/lib/eco-model";
import { FeedbackMessage } from "./EcoForms";
import ZoneEditor from "./ZoneEditor";

type Option = Pick<Entry, "id" | "title">;

function handle(action: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const input = new FormData(event.currentTarget, submitter);
    startTransition(() => action(input));
  };
}

export function EntryEditor({ kind, entry, units, events, boundaries, reviewer }: {
  kind: Collection; entry?: RecordData & { id: string }; units: Option[]; events: Option[]; boundaries: (Option & Pick<Entry, "polygons">)[]; reviewer: boolean;
}) {
  const [status, action, pending] = useActionState(updateEntry, {});
  const areas = kind === "zones" || kind === "municipalities";
  const directionsField = kind === "units" || kind === "events";
  const accountLinks = ["zones", "events", "results", "monitoring"].includes(kind);
  const position = ["units", "events", "monitoring"].includes(kind);
  return <form className="ea-form" action={action} onSubmit={handle(action)}>
    <input type="hidden" name="kind" value={kind} />{entry && <input type="hidden" name="id" value={entry.id} />}
    <label>Название<input name="title" defaultValue={entry?.title} maxLength={150} required /></label>
    <label>Описание<textarea name="description" rows={4} defaultValue={entry?.description} maxLength={12000} required /></label>
    <div className="ea-form-grid">
      {!["materials", "news"].includes(kind) && <label>Территория<input name="territory" defaultValue={entry?.territory} /></label>}
      {reviewer && accountLinks && <label>Отряд<select name="unit" defaultValue={entry?.unit} required={kind !== "monitoring"}><option value="">Выберите отряд</option>{units.map((unit) => <option key={unit.id} value={unit.id}>{unit.title}</option>)}</select></label>}
      {kind === "results" && <label>Мероприятие<select required name="event" defaultValue={entry?.event}><option value="">Выберите мероприятие</option>{events.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</select></label>}
      {(directionsField || kind === "materials") && <label>Направление<select name="category" defaultValue={entry?.category}><option value="">Выберите направление</option>{(kind === "materials" ? materialCategories : directions).map((value) => <option key={value}>{value}</option>)}</select></label>}
      {kind === "news" && <label>Категория<input name="category" defaultValue={entry?.category} /></label>}
      {((kind === "units" && reviewer) || kind === "events") && <label>Рабочий статус<select name="state" defaultValue={entry?.state}>{(kind === "units" ? unitStates : eventStates).map((value) => <option key={value}>{value}</option>)}</select></label>}
      {["events", "results", "news"].includes(kind) && <label>Дата<input type="date" name="date" defaultValue={entry?.date} required={kind === "events"} /></label>}
      {kind === "units" && <><label>Организация<input name="organization" defaultValue={entry?.organization} /></label><label>Год создания<input name="year" inputMode="numeric" pattern="[0-9]{4}" defaultValue={entry?.year} /></label></>}
      {kind === "events" && <><label>Начало<input type="time" name="time" defaultValue={entry?.time} /></label><label>Окончание<input type="time" name="endTime" defaultValue={entry?.endTime} /></label><label>Место проведения<input name="address" defaultValue={entry?.address} /></label></>}
      {position && <><label>Долгота<input name="longitude" type="number" step="any" defaultValue={entry?.coordinates?.[0]} /></label><label>Широта<input name="latitude" type="number" step="any" defaultValue={entry?.coordinates?.[1]} /></label></>}
      {kind === "results" && <><label>Значение<input type="number" min="0" step="any" name="quantity" defaultValue={entry?.quantity} /></label><label>Единица измерения<input name="measure" defaultValue={entry?.measure} /></label></>}
    </div>
    {kind === "units" && <><label>Контакт для публикации<input name="contact" defaultValue={entry?.contact} /></label><label className="ea-checkbox"><input type="checkbox" name="contactPublic" defaultChecked={!!entry?.contact} />Контакт согласован для публикации</label></>}
    {areas ? <>
      <ZoneEditor shape={entry?.polygons} editable={kind === "zones"} presets={boundaries} />
      {kind === "zones" && <label className="ea-checkbox"><input type="checkbox" name="allowOverlap" />Подтверждаю согласованное пересечение зон</label>}
    </> : <div className="ea-form-grid">
      <label>{entry?.image ? "Заменить изображение" : "Изображение"}<input name="image" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      {(kind === "materials" || kind === "results") && <label>{entry?.document ? "Заменить PDF" : "Документ PDF"}<input name="document" type="file" accept="application/pdf" /></label>}
    </div>}
    <div className="ea-actions">
      {kind === "zones" && reviewer ? <>
        <button className="ea-btn" name="intent" value="publish" disabled={pending}>Сохранить на карте</button>
        <button className="ea-btn ea-btn-line" name="intent" value="draft" disabled={pending}>Сохранить черновик</button>
      </> : <>
        <button className="ea-btn" name="intent" value="draft" disabled={pending}>Сохранить черновик</button>
        <button className="ea-btn ea-btn-line" name="intent" value="review" disabled={pending}>Отправить на проверку</button>
      </>}
    </div>
    <FeedbackMessage value={status} />
  </form>;
}

export function ModerationForm({ id, kind }: { id: string; kind: Collection }) {
  const [status, action, pending] = useActionState(moderate, {});
  return <form className="ea-form" action={action} onSubmit={handle(action)}>
    <input type="hidden" name="id" value={id} />
    <label>Решение<select name="status"><option value="review">На проверку</option><option value="changes">На доработку</option>
      <option value="rejected">Отклонить</option>{kind !== "applications" && <option value="published">Опубликовать</option>}<option value="archived">В архив</option></select></label>
    <label>Комментарий<textarea name="comment" rows={2} maxLength={1000} /></label>
    {kind === "zones" && <label className="ea-checkbox"><input type="checkbox" name="allowOverlap" />Подтверждаю согласованное пересечение зон</label>}
    <button className="ea-btn ea-btn-line" disabled={pending}>Изменить статус</button><FeedbackMessage value={status} />
  </form>;
}

export function AccountForm({ units, existing }: { units: Option[]; existing?: {
  id: string; email: string; role: Role; unit: string | null; requestedUnit: string | null; disabled: boolean;
} }) {
  const [status, action, pending] = useActionState(updateAccount, {});
  const [unit, setUnit] = useState(existing?.unit ?? "");
  return <form className="ea-form" action={action} onSubmit={handle(action)}>
    {existing && <input type="hidden" name="id" value={existing.id} />}
    <label>Email пользователя<input name="email" type="email" defaultValue={existing?.email} required={!existing} autoComplete="off" /></label>
    <label>Новый пароль<input name="password" type="password" minLength={12} maxLength={200} autoComplete="new-password" /></label>
    <div className="ea-form-grid">
      <label>Роль<select name="role" defaultValue={existing?.role ?? "smm"} onChange={(event) => {
        const requested = existing?.requestedUnit;
        if (event.target.value === "leader" && !unit && requested && units.some((item) => item.id === requested)) setUnit(requested);
      }}>{(existing ? roles : roles.filter(isStaff)).map((role) => <option key={role} value={role}>{roleNames[role]}</option>)}</select></label>
      {existing && <label>Отряд<select name="unit" value={unit} onChange={(event) => setUnit(event.target.value)}><option value="">Без привязки</option>{units.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
    </div>
    <label className="ea-checkbox"><input name="disabled" type="checkbox" defaultChecked={existing?.disabled} />Заблокировать вход</label>
    <button className="ea-btn" disabled={pending}>Сохранить учётную запись</button><FeedbackMessage value={status} />
  </form>;
}

