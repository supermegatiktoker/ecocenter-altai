"use client";

import { useActionState } from "react";
import { updateSiteCopy } from "@/app/admin/actions";
import { FeedbackMessage } from "./EcoForms";
import { submitForm } from "./MemberForms";

export default function SiteCopyForm({ fields }: { fields: { key: string; label: string; value: string }[] }) {
  const [state, action, pending] = useActionState(updateSiteCopy, {});
  return <form className="ea-form" action={action} onSubmit={submitForm(action)}>
    {fields.map(({ key, label, value }) => <label key={key}>{label}
      {key === "email" || key === "community" ? <input type={key === "email" ? "email" : "url"} name={key} maxLength={400} defaultValue={value} /> :
        <textarea name={key} rows={3} maxLength={800} required defaultValue={value} />}
    </label>)}
    <button className="ea-btn" disabled={pending}>Обновить сайт</button><FeedbackMessage value={state} />
  </form>;
}
