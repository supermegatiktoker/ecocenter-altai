"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { currentUser, sessionCookie, sessionOptions } from "@/lib/eco-access";
import { isStaff, type RecordData } from "@/lib/eco-model";
import { allowRate, closeSession, database, log, passwordHash, record, registrationUnit, sessionFor, transaction } from "@/lib/eco-store";
import type { Feedback } from "@/app/admin/actions";

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const field = (form: FormData, name: string, maximum = 80) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, maximum) : "";
};

export async function register(_previous: Feedback, form: FormData): Promise<Feedback> {
  const givenName = field(form, "givenName"), familyName = field(form, "familyName");
  const email = field(form, "email", 254).toLowerCase();
  const requestedUnit = field(form, "unit");
  const password = form.get("password");
  if (!givenName || !familyName || !emailPattern.test(email) || email.endsWith(".invalid") ||
      typeof password !== "string" || password.length < 12 || password.length > 200 ||
      form.get("consent") !== "on") return { error: "Укажите имя, фамилию, email, пароль от 12 символов и подтвердите согласие." };
  if (!allowRate("register:all", 35, 60_000) || !allowRate("register:" + email, 5, 15 * 60_000)) return { error: "Попробуйте зарегистрироваться позже." };
  const id = randomUUID();
  const result = transaction(() => {
    if (!registrationUnit(requestedUnit)) return undefined;
    return database().prepare(`INSERT INTO users (id,email,password,role,given_name,family_name,profile_public,requested_unit)
      VALUES (?,?,?,'participant',?,?,?,?) ON CONFLICT(email) DO NOTHING`)
      .run(id, email, passwordHash(password), givenName, familyName, Number(form.get("visible") === "on"), requestedUnit);
  });
  if (!result) return { error: "Выберите действующий экоотряд из списка." };
  if (!result.changes) return { error: "Этот email уже используется. Войдите в существующую учётную запись." };
  const jar = await cookies();
  closeSession(jar.get(sessionCookie)?.value);
  jar.set(sessionCookie, sessionFor({ id, email, role: "participant", unit: null }), sessionOptions);
  redirect("/account");
}

export async function updateProfile(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  if (!user || isStaff(user.role)) return { error: "Доступ закрыт." };
  const givenName = field(form, "givenName"), familyName = field(form, "familyName");
  if (!givenName || !familyName) return { error: "Заполните имя и фамилию." };
  const file = form.get("avatar");
  let avatar: Buffer | undefined;
  if (file instanceof File && file.size) {
    if (file.size > 2 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(file.type)) return { error: "Выберите JPEG, PNG или WebP до 2 МБ." };
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16_000_000 });
      const { format } = await image.metadata();
      if (!format || !["jpeg","png","webp"].includes(format)) return { error: "Файл должен быть изображением JPEG, PNG или WebP." };
      avatar = await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 83 }).toBuffer();
    } catch { return { error: "Не удалось прочитать изображение." }; }
  }
  transaction(() => {
    const db = database();
    db.prepare("UPDATE users SET given_name=?,family_name=?,profile_public=? WHERE id=?")
      .run(givenName, familyName, Number(form.get("visible") === "on"), user.id);
    if (avatar) db.prepare(`INSERT INTO avatars (user,mime,data) VALUES (?,'image/webp',?)
      ON CONFLICT(user) DO UPDATE SET data=excluded.data,mime=excluded.mime`).run(user.id, avatar);
    else if (form.get("removeAvatar") === "on") db.prepare("DELETE FROM avatars WHERE user=?").run(user.id);
  });
  revalidatePath("/", "layout");
  return { success: "Профиль обновлён." };
}

export async function renameUnit(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  const title = field(form,"title",150);
  if (user?.role !== "leader" || !user.unit) return { error: "Доступ закрыт." };
  if (!title) return { error: "Укажите название отряда." };
  const unitId = user.unit;
  const success = transaction(() => {
    const unit = record(unitId);
    if (!unit || unit.kind !== "units" || unit.status === "archived") return false;
    const rename = (json: string) => JSON.stringify({ ...JSON.parse(json) as RecordData, title });
    database().prepare("UPDATE records SET draft=?,live=?,updated=? WHERE id=?")
      .run(rename(unit.draft), unit.live ? rename(unit.live) : null, new Date().toISOString(), unit.id);
    log(user.id, unit.id, "unit-renamed");
    return true;
  });
  if (!success) return { error: "Отряд недоступен." };
  revalidatePath("/", "layout");
  return { success: "Название отряда изменено." };
}

export async function changeMember(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  if (user?.role !== "leader" || !user.unit) return { error: "Доступ закрыт." };
  const unit = user.unit;
  const intent = field(form, "intent");
  const id = field(form, "id"), email = field(form,"email",254).toLowerCase(), label = field(form,"label");
  const result = transaction(() => {
    const row = record(unit);
    if (!row || row.status === "archived") return false;
    const db = database();
    const member = intent === "add" ? db.prepare(`UPDATE users SET unit=?,unit_label=? WHERE (email=? OR id=?)
      AND role='participant' AND unit IS NULL AND disabled=0 RETURNING id`).get(unit,label,email,email)
      : intent === "remove" ? db.prepare(`UPDATE users SET unit=NULL,unit_label='' WHERE id=? AND unit=?
        AND role='participant' AND disabled=0 RETURNING id`).get(id,unit)
      : intent === "edit" ? db.prepare(`UPDATE users SET unit_label=? WHERE id=? AND unit=?
        AND role='participant' AND disabled=0 RETURNING id`).get(label,id,unit)
      : undefined;
    if (member) log(user.id, unit, "member-" + intent, String(member.id));
    return !!member;
  });
  if (!result) return { error: "Изменение не выполнено. Для добавления нужен зарегистрированный участник без отряда." };
  revalidatePath("/", "layout");
  return { success: intent === "add" ? "Участник добавлен." : intent === "remove" ? "Участник исключён из отряда." : "Данные участника обновлены." };
}
