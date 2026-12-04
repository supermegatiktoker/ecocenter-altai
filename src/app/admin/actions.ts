"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { canReview, canWrite, currentUser, sessionCookie, sessionOptions } from "@/lib/eco-access";
import { coordinates, overlaps, parseShape } from "@/lib/eco-geometry";
import { cityForTerritory, findCity, insideCity, todayInAltai } from "@/lib/eco-cities";
import { asCollection, eventStates, isStaff, roles, type Cleanup, type Collection, type RecordData, type Role, type Shape } from "@/lib/eco-model";
import { allowRate, authenticate, closeSession, database, log, passwordHash, record, records, save, sessionFor, setStatus, transaction, type Moderation } from "@/lib/eco-store";
import { siteCopyId, siteFields } from "@/lib/eco-site";

export type Feedback = { error?: string; success?: string; reset?: boolean };
const text = (form: FormData, key: string, maximum = 400) => String(form.get(key) ?? "").trim().slice(0, maximum);
const validEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

async function loginFor(form: FormData, staff: boolean): Promise<Feedback> {
  const email = text(form, "email", 254).toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!validEmail.test(email) || password.length > 200 ||
      !allowRate("login:all", 85, 60_000) || !allowRate("login:" + email, 8, 15 * 60_000)) return { error: "Не удалось войти. Проверьте данные или попробуйте позже." };
  const jar = await cookies();
  const user = authenticate(email, password);
  if (!user || isStaff(user.role) !== staff) return { error: "Не удалось войти. Проверьте email и пароль." };
  closeSession(jar.get(sessionCookie)?.value);
  jar.set(sessionCookie, sessionFor(user), sessionOptions);
  redirect(staff ? "/admin" : "/account");
}

export async function login(_previous: Feedback, form: FormData) {
  return loginFor(form, false);
}

export async function loginStaff(_previous: Feedback, form: FormData) {
  return loginFor(form, true);
}

export async function logout() {
  const user = await currentUser();
  const jar = await cookies();
  closeSession(jar.get(sessionCookie)?.value);
  jar.delete(sessionCookie);
  redirect(user && isStaff(user.role) ? "/staff/sign-in" : "/login");
}

async function attachment(file: FormDataEntryValue | null, kind: "image" | "document", limit = 2) {
  if (!(file instanceof File) || !file.size) return undefined;
  if (file.size > limit * 1024 * 1024) throw new Error(`Размер вложения должен быть до ${limit} МБ.`);
  const data = Buffer.from(await file.arrayBuffer());
  let mime: string | undefined;
  if (kind === "document" && data.subarray(0, 5).toString() === "%PDF-") mime = "application/pdf";
  if (kind === "image" && data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") mime = "image/png";
  if (kind === "image" && data.subarray(0, 3).toString("hex") === "ffd8ff") mime = "image/jpeg";
  if (kind === "image" && data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP") mime = "image/webp";
  if (!mime || mime !== file.type) throw new Error("Допустимы фотографии JPEG, PNG, WebP и документы PDF.");
  return { id: randomUUID(), data, mime };
}

function validateCleanup(cleanup: Cleanup, publishing: boolean) {
  const city = findCity(cleanup.city);
  const unitRecord = record(cleanup.unit);
  const unit = unitRecord?.kind === "units" && unitRecord.live ? JSON.parse(unitRecord.live) as RecordData : undefined;
  if (!city || !unit || cityForTerritory(unit.territory)?.id !== city.id) throw new Error("Выберите опубликованный отряд этого города.");
  if (!insideCity(city, cleanup.coordinates)) throw new Error("Укажите место уборки в пределах выбранного города.");
  if (!cleanup.place || !validDate(cleanup.date) || cleanup.date > todayInAltai()) throw new Error("Укажите место и дату проведённой уборки.");
  if (publishing && (!cleanup.participantsPhoto || !cleanup.sitePhoto)) throw new Error("Добавьте фото участников и фото места уборки перед публикацией.");
}

function checkLinks(kind: Collection, data: RecordData) {
  const targets = [[data.unit, "units"], [data.event, "events"]] as const;
  if (targets.some(([id, target]) => id && record(id)?.kind !== target)) throw new Error("Связанная запись не найдена.");
  if (kind === "results" && data.event) {
    const event = record(data.event);
    if (event?.owner !== data.unit) throw new Error("Выберите мероприятие указанного отряда.");
  }
}

function checkZone(data: RecordData, id?: string) {
  if (!data.polygons) return;
  const polygons = data.polygons;
  for (const zone of records("zones")) {
    if (zone.id === id || zone.status === "archived") continue;
    const versions = [zone.draft, zone.live].filter(Boolean) as string[];
    if (versions.some((serialized) => {
      const other = JSON.parse(serialized) as RecordData;
      return other.unit !== data.unit && other.polygons && overlaps(polygons, other.polygons);
    })) return JSON.parse(zone.draft).title as string;
  }
}

export async function updateEntry(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  const kind = asCollection(text(form, "kind"));
  const id = text(form, "id");
  if (!user || !kind) return { error: "Доступ закрыт." };
  const first = id ? record(id) : undefined;
  if ((id && first?.kind !== kind) || !canWrite(user, kind, first)) return { error: "Доступ закрыт." };

  const isCleanup = kind === "news" && form.get("cleanupEnabled") === "on";
  let image, document, participantsPhoto, sitePhoto;
  let polygons: Shape | undefined;
  try {
    [image, document, participantsPhoto, sitePhoto] = await Promise.all([
      attachment(form.get("image"), "image"),
      attachment(form.get("document"), "document"),
      isCleanup ? attachment(form.get("participantsPhoto"), "image", 1.5) : undefined,
      isCleanup ? attachment(form.get("sitePhoto"), "image", 1.5) : undefined,
    ]);
    if (kind === "zones" || kind === "municipalities") {
      const source = text(form, "boundary", 850_000);
      const municipality = text(form, "boundarySource");
      const imported = municipality && record(municipality);
      if (kind === "zones" && imported && imported.kind === "municipalities" && imported.live) {
        polygons = (JSON.parse(imported.live) as RecordData).polygons;
      } else {
        polygons = parseShape(source);
      }
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Проверьте границы и вложения." };
  }

  const title = text(form, "title", 150);
  const description = text(form, "description", 12_000);
  const date = text(form, "date", 10) || (kind === "news" || kind === "results" ? new Date().toISOString().slice(0, 10) : undefined);
  const quantity = text(form, "quantity", 30);
  const measure = text(form, "measure", 80);
  const state = text(form, "state") || undefined;
  const editor = canReview(user.role, kind);
  const publish = editor && (kind === "news" || kind === "zones") && form.get("intent") === "publish";
  const lng = text(form, "longitude"), lat = text(form, "latitude");
  if (!title || !description || (date && !validDate(date)) ||
      (kind === "events" && (!date || !state || !eventStates.includes(state))) ||
      (quantity && (!Number.isFinite(Number(quantity)) || Number(quantity) < 0 || !measure))) return { error: "Проверьте заголовок, описание, дату, статус и единицы измерения." };
  let savedId: string | undefined;
  try {
    transaction(() => {
      const existing = id ? record(id) : undefined;
      if ((id && existing?.kind !== kind) || !canWrite(user, kind, existing)) throw new Error("Доступ закрыт.");
      const previous = existing ? JSON.parse(existing.draft) as RecordData : undefined;
      const data: RecordData = {
        title, description, date, state,
        format: kind === "news" && form.get("format") === "rich" ? "rich" : undefined,
        territory: text(form, "territory") || undefined, category: text(form, "category") || undefined,
        event: kind === "results" ? text(form, "event") || undefined : undefined,
        unit: kind === "units" ? undefined : (editor ? text(form, "unit") || undefined : user.unit ?? undefined),
        address: text(form, "address") || undefined, organization: text(form, "organization") || undefined,
        contact: form.get("contactPublic") === "on" ? text(form, "contact") || undefined : undefined,
        year: text(form, "year", 4) || undefined, time: text(form, "time", 5) || undefined,
        endTime: text(form, "endTime", 5) || undefined, quantity: quantity ? Number(quantity) : undefined,
        measure: measure || undefined, polygons, coordinates: lng || lat ? coordinates([lng ? Number(lng) : NaN, lat ? Number(lat) : NaN]) : undefined,
        image: image?.id ?? previous?.image, document: document?.id ?? previous?.document,
      };
      if (isCleanup) {
        const longitude = text(form, "cleanupLongitude");
        const latitude = text(form, "cleanupLatitude");
        if (!longitude || !latitude) throw new Error("Отметьте место уборки на карте или введите координаты.");
        data.cleanup = {
          city: text(form, "cleanupCity"), unit: text(form, "cleanupUnit"),
          date: text(form, "cleanupDate", 10), place: text(form, "cleanupPlace", 240),
          coordinates: coordinates([Number(longitude), Number(latitude)]),
          participantsPhoto: participantsPhoto?.id ?? previous?.cleanup?.participantsPhoto,
          sitePhoto: sitePhoto?.id ?? previous?.cleanup?.sitePhoto,
        };
        validateCleanup(data.cleanup, form.get("intent") === "publish");
        data.territory = findCity(data.cleanup.city)?.title;
      }
      if (kind === "units" && !editor) data.state = previous?.state;
      if (["zones", "events", "results"].includes(kind) && !data.unit) throw new Error("Укажите связанный отряд.");
      if (kind === "results" && !data.event) throw new Error("Укажите связанное мероприятие.");
      checkLinks(kind, data);
      if (publish && kind === "zones" && (!data.unit || !record(data.unit)?.live)) throw new Error("Сначала опубликуйте связанный отряд.");
      const collision = kind === "zones" && checkZone(data, id);
      if (collision && form.get("allowOverlap") !== "on") throw new Error("Граница пересекается с зоной «" + collision + "». Подтвердите пересечение, если оно согласовано.");
      const saved = save(kind, data, data.unit ?? null, form.get("intent") === "review" ? "review" : "draft", user.id, existing);
      savedId = saved;
      for (const file of [image, document, participantsPhoto, sitePhoto]) if (file) database().prepare("INSERT INTO files VALUES (?,?,?,?)").run(file.id, saved, file.mime, file.data);
      if (publish) {
        const draft = record(saved);
        if (draft) setStatus(draft, "published", user, "");
      }
      if (collision) log(user.id, saved, "overlap-approved", collision);
    });
  } catch (error) { return { error: error instanceof Error ? error.message : "Не удалось сохранить запись." }; }
  if (publish) revalidatePath("/", "layout");
  else revalidatePath("/admin");
  if ((kind === "news" || kind === "zones") && !id && savedId) redirect(`/admin?section=${kind}&edit=${savedId}&saved=1`);
  if (user.role === "leader") revalidatePath("/account/team-content");
  return { success: publish ? (kind === "zones" ? "Границы зоны обновлены на карте." : "Новость опубликована.") : "Изменения сохранены.", reset: !id };
}

const moderation: Moderation[] = ["review", "changes", "rejected", "published", "archived"];

export async function moderate(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser(), id = text(form, "id"), status = text(form, "status") as Moderation;
  const comment = text(form, "comment", 1000);
  if (!user || !moderation.includes(status)) return { error: "Доступ закрыт." };
  if (["rejected", "changes"].includes(status) && !comment) return { error: "Укажите причину решения." };
  try {
    transaction(() => {
      const entry = record(id);
      if (!entry || !canReview(user.role, entry.kind)) throw new Error("Доступ закрыт.");
      if (status === "published") {
        const data = JSON.parse(entry.draft) as RecordData;
        if (entry.kind === "news" && data.cleanup) validateCleanup(data.cleanup, true);
        checkLinks(entry.kind, data);
        if ((data.unit && !record(data.unit)?.live) || (data.event && !record(data.event)?.live)) throw new Error("Сначала опубликуйте связанный отряд и мероприятие.");
        const collision = entry.kind === "zones" && checkZone(data, id);
        if (collision && form.get("allowOverlap") !== "on") throw new Error("Зона пересекает «" + collision + "». Подтвердите согласованное пересечение.");
        if (collision) log(user.id, entry.id, "overlap-approved", collision);
      }
      setStatus(entry, status, user, comment);
    });
  } catch (error) { return { error: error instanceof Error ? error.message : "Не удалось изменить статус." }; }
  revalidatePath("/", "layout");
  return { success: "Статус изменён." };
}

export async function submitApplication(_previous: Feedback, form: FormData): Promise<Feedback> {
  const title = text(form, "title", 150), contact = text(form, "email", 254).toLowerCase();
  const description = text(form, "description", 3500), territory = text(form, "territory");
  const category = text(form, "category") === "Сотрудничество" ? "Сотрудничество" : "Подключение отряда";
  if (!title || !description || !territory || !validEmail.test(contact) || form.get("consent") !== "on") return { error: "Проверьте обязательные поля и согласие." };
  if (form.get("website") || !allowRate("application:all", 30, 60_000) || !allowRate("application:" + contact, 4, 60 * 60_000)) return { error: "Заявка не принята. Попробуйте позже." };
  transaction(() => save("applications", { title, contact, description, territory, category }, null, "review", null));
  revalidatePath("/admin");
  return { success: "Заявка принята и передана на проверку.", reset: true };
}

export async function updateAccount(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  const role = text(form, "role") as Role;
  const unit = isStaff(role) ? null : text(form, "unit") || null;
  const email = text(form, "email", 254).toLowerCase();
  const accountId = text(form, "id");
  const password = String(form.get("password") ?? "");
  const disabled = form.get("disabled") === "on";
  if (user?.role !== "admin") return { error: "Доступ закрыт." };
  if (((!accountId || email) && (!validEmail.test(email) || email.endsWith(".invalid"))) || !roles.includes(role) || password.length > 200 || (password && password.length < 12)) return { error: "Укажите email и пароль длиной от 12 символов для нового пользователя." };
  const result = transaction((): Feedback => {
    const existing = accountId ? database().prepare("SELECT id,email,role,unit FROM users WHERE id=?").get(accountId) :
      database().prepare("SELECT id,email,role,unit FROM users WHERE email=?").get(email);
    if (accountId && !existing) return { error: "Учётная запись не найдена." };
    if (existing?.id === user.id) return { error: "Для изменения этой учётной записи нужен другой сисадмин." };
    if (!existing && !isStaff(role)) return { error: "Руководитель или участник сначала регистрируется на сайте самостоятельно." };
    if ((role === "leader" && !unit) || (unit && record(unit)?.kind !== "units") || (!existing && !password)) return { error: "Для руководителя укажите отряд, для новой учётной записи — пароль." };
    if (existing?.role !== role && isStaff(role) && !password) return { error: "При назначении служебной роли задайте новый пароль." };
    const loginEmail = email || String(existing?.email ?? "");
    if (isStaff(role) && loginEmail.endsWith(".invalid")) return { error: "Для служебного входа укажите email." };
    if (existing && database().prepare("SELECT 1 FROM users WHERE email=? AND id<>?").get(loginEmail, existing.id)) return { error: "Этот email уже используется." };
    const id = existing?.id as string | undefined ?? randomUUID();
    if (!existing) database().prepare("INSERT INTO users (id,email,password,role,unit,disabled) VALUES (?,?,?,?,?,?)").run(id, email, passwordHash(password), role, unit, Number(disabled));
    else {
      database().prepare("UPDATE users SET email=?,role=?,unit=?,disabled=?,unit_label=CASE WHEN unit IS ? THEN unit_label ELSE '' END WHERE id=?").run(loginEmail, role, unit, Number(disabled), unit, id);
      if (password) database().prepare("UPDATE users SET password=? WHERE id=?").run(passwordHash(password), id);
      database().prepare("DELETE FROM sessions WHERE user=?").run(id);
    }
    log(user.id, id, "account-updated", role);
    return { success: "Учётная запись сохранена." };
  });
  if (result.success) revalidatePath("/", "layout");
  return result;
}

export async function updateSiteCopy(_previous: Feedback, form: FormData): Promise<Feedback> {
  const user = await currentUser();
  if (user?.role !== "admin") return { error: "Доступ закрыт." };
  const fields = Object.fromEntries(siteFields.map(([key]) => [key, text(form, key, key === "email" || key === "community" ? 400 : 800)]));
  if (!fields.homeLead || !fields.network || !fields.mission) return { error: "Заполните описание, миссию и информацию о сети." };
  if (fields.email && !validEmail.test(fields.email)) return { error: "Укажите действительный email." };
  if (fields.community) {
    try { if (new URL(fields.community).protocol !== "https:") throw new Error(); }
    catch { return { error: "Укажите HTTPS-ссылку на сообщество." }; }
  }
  transaction(() => {
    const data = JSON.stringify(fields);
    database().prepare(`INSERT INTO records (id,kind,status,draft,live,updated) VALUES (?,'site-copy','published',?,?,?)
      ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,live=excluded.live,updated=excluded.updated`)
      .run(siteCopyId,data,data,new Date().toISOString());
    log(user.id,siteCopyId,"site-updated");
  });
  revalidatePath("/", "layout");
  return { success: "Публичные страницы обновлены." };
}

