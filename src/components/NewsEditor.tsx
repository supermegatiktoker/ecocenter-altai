"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { moderate, updateEntry } from "@/app/admin/actions";
import type { RecordData } from "@/lib/eco-model";
import { FeedbackMessage } from "./EcoForms";
import { submitForm } from "./MemberForms";
import NewsBody from "./NewsBody";
import CleanupFields, { type CleanupUnitOption } from "./CleanupFields";
import CleanupPhotos from "./CleanupPhotos";

export default function NewsEditor({ entry, published, units }: { entry?: RecordData & { id: string }; published: boolean; units: CleanupUnitOption[] }) {
  const [title, setTitle] = useState(entry?.title ?? "");
  const [body, setBody] = useState(entry?.description ?? "");
  const [preview, setPreview] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [state, action, pending] = useActionState(updateEntry, {});
  const [archive, archiveAction, archiving] = useActionState(moderate, {});

  const format = (kind: "bold" | "italic" | "heading" | "list" | "link") => {
    const input = textarea.current;
    if (!input) return;
    const { selectionStart: start, selectionEnd: end } = input;
    const selection = body.slice(start, end);
    const lineStart = start > 0 ? body.lastIndexOf("\n", start - 1) + 1 : 0;
    const selected = selection || (kind === "link" ? "текст ссылки" : kind === "heading" ? "Подзаголовок" : "текст");
    const insert = {
      bold: `**${selected}**`,
      italic: `_${selected}_`,
      heading: "## " + (selection || body.slice(lineStart, start) || selected),
      list: (selection || body.slice(lineStart, start) || selected).split("\n").map((line) => "- " + line).join("\n"),
      link: `[${selected}](https://example.org)`,
    }[kind];
    const byLine = kind === "heading" || kind === "list";
    const from = byLine ? lineStart : start;
    const value = byLine && start !== lineStart && selection ? "\n" + insert : insert;
    const first = byLine && start !== lineStart && selection ? start : from;
    setBody(body.slice(0, first) + value + body.slice(end));
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(first + value.length, first + value.length); });
  };

  return <div className="ea-stack">
    <form className="ea-form" action={action} onSubmit={submitForm(action)}>
      <input type="hidden" name="kind" value="news" /><input type="hidden" name="format" value="rich" />
      {entry && <input type="hidden" name="id" value={entry.id} />}
      <label>Заголовок<input name="title" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={150} /></label>
      <div className="ea-form-grid">
        <label>Категория<input name="category" defaultValue={entry?.category} /></label>
        <label>Дата публикации<input name="date" type="date" defaultValue={entry?.date} /></label>
      </div>
      <div className="ea-news-tools" role="group" aria-label="Форматирование текста">
        <button type="button" className="ea-btn ea-btn-line" onClick={() => format("bold")} disabled={preview}>Жирный</button>
        <button type="button" className="ea-btn ea-btn-line" onClick={() => format("italic")} disabled={preview}>Курсив</button>
        <button type="button" className="ea-btn ea-btn-line" onClick={() => format("heading")} disabled={preview}>Подзаголовок</button>
        <button type="button" className="ea-btn ea-btn-line" onClick={() => format("list")} disabled={preview}>Список</button>
        <button type="button" className="ea-btn ea-btn-line" onClick={() => format("link")} disabled={preview}>Ссылка</button>
        <button type="button" className="ea-btn ea-btn-line" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "К редактированию" : "Предпросмотр"}</button>
      </div>
      <label style={preview ? { display: "none" } : undefined}>Текст новости<textarea ref={textarea} name="description" rows={12}
        value={body} onChange={(event) => setBody(event.target.value)} required={!preview} maxLength={12000} /></label>
      {preview && <article className="ea-panel" aria-label="Предпросмотр новости"><h2>{title || "Заголовок новости"}</h2><NewsBody text={body} rich /></article>}
      <CleanupFields entry={entry?.cleanup} units={units} />
      {entry?.cleanup && <CleanupPhotos cleanup={entry.cleanup} />}
      <label>{entry?.image ? "Заменить обложку" : "Обложка"}<input name="image" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      <div className="ea-actions">
        <button className="ea-btn ea-btn-line" name="intent" value="draft" disabled={pending}>Сохранить черновик</button>
        <button className="ea-btn" name="intent" value="publish" disabled={pending}>{published ? "Обновить публикацию" : "Опубликовать"}</button>
        {published && entry && <Link className="ea-arrow-link" href={`/news/${entry.id}`}>На сайте ↗</Link>}
      </div><FeedbackMessage value={state} />
    </form>
    {entry && <form className="ea-form" action={archiveAction} onSubmit={(event) => {
      if (!window.confirm("Удалить новость с сайта? В кабинете её можно восстановить из архива.")) { event.preventDefault(); return; }
      submitForm(archiveAction)(event);
    }}>
      <input type="hidden" name="id" value={entry.id} /><input type="hidden" name="status" value="archived" />
      <button className="ea-btn ea-btn-line" disabled={archiving}>Удалить с сайта</button><FeedbackMessage value={archive} />
    </form>}
  </div>;
}
