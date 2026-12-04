import { randomUUID, scryptSync, randomBytes, timingSafeEqual, createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Collection, Entry, RecordData, Role } from "./eco-model";

export type User = { id: string; email: string; role: Role; unit: string | null };
export type Moderation = "draft" | "review" | "changes" | "rejected" | "published" | "archived";
export type Stored = { id: string; kind: Collection; owner: string | null; status: Moderation; draft: string; live: string | null; updated: string };
let instance: DatabaseSync | undefined;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export function database() {
  if (instance) return instance;
  const path = resolve(/* turbopackIgnore: true */ process.env.ECO_DATABASE_PATH || ".eco-data/platform.sqlite");
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
  if (version > 3) {
    db.close();
    throw new Error("База данных создана более новой версией приложения.");
  }
  if (version < 3) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (Number(db.prepare("PRAGMA user_version").get()?.user_version) === 0) db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner TEXT REFERENCES records(id),
      status TEXT NOT NULL, draft TEXT NOT NULL, live TEXT, updated TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS records_by_kind ON records(kind, updated DESC);
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
      role TEXT NOT NULL, unit TEXT REFERENCES records(id), disabled INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit (
      seq INTEGER PRIMARY KEY, record TEXT, actor TEXT, action TEXT NOT NULL, detail TEXT NOT NULL, at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate (
      key TEXT PRIMARY KEY, count INTEGER NOT NULL, reset INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY, record TEXT NOT NULL REFERENCES records(id), mime TEXT NOT NULL, data BLOB NOT NULL
    );
    PRAGMA user_version = 1;
      `);
      if (Number(db.prepare("PRAGMA user_version").get()?.user_version) === 1) {
        db.exec(`
          ALTER TABLE users ADD COLUMN given_name TEXT NOT NULL DEFAULT '';
          ALTER TABLE users ADD COLUMN family_name TEXT NOT NULL DEFAULT '';
          ALTER TABLE users ADD COLUMN vk_id TEXT;
          ALTER TABLE users ADD COLUMN vk_avatar TEXT;
          ALTER TABLE users ADD COLUMN profile_public INTEGER NOT NULL DEFAULT 0;
          ALTER TABLE users ADD COLUMN unit_label TEXT NOT NULL DEFAULT '';
          CREATE UNIQUE INDEX users_by_vk ON users(vk_id);
          CREATE INDEX users_by_unit ON users(unit, role);
          CREATE TABLE avatars (user TEXT PRIMARY KEY REFERENCES users(id), mime TEXT NOT NULL, data BLOB NOT NULL);
          UPDATE users SET role=CASE
            WHEN role='editor' THEN 'smm'
            WHEN role='coordinator' AND unit IS NOT NULL THEN 'leader'
            ELSE 'participant' END
          WHERE role IN ('editor','coordinator','representative');
          DELETE FROM sessions;
          PRAGMA user_version = 2;
        `);
      }
      if (Number(db.prepare("PRAGMA user_version").get()?.user_version) === 2) {
        db.exec(`
          ALTER TABLE users ADD COLUMN requested_unit TEXT REFERENCES records(id);
          CREATE INDEX users_by_requested_unit ON users(requested_unit);
          PRAGMA user_version = 3;
        `);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      db.close();
      throw error;
    }
  }
  instance = db;
  return db;
}

export function transaction<T>(work: () => T): T {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function log(actor: string | null, record: string | null, action: string, detail = "") {
  database().prepare("INSERT INTO audit (record,actor,action,detail,at) VALUES (?,?,?,?,?)")
    .run(record, actor, action, detail, new Date().toISOString());
}

export function record(id: string) {
  return database().prepare("SELECT * FROM records WHERE id = ?").get(id) as Stored | undefined;
}

export function records(kind: Collection) {
  return database().prepare("SELECT * FROM records WHERE kind = ? ORDER BY updated DESC").all(kind) as Stored[];
}

export function publicEntries(kind: Collection): Entry[] {
  if (kind === "applications") return [];
  return records(kind).flatMap(({ live, id, updated }) => live ? [{ ...JSON.parse(live) as RecordData, id, updated }] : []);
}

export function registrationUnit(id: string) {
  const entry = record(id);
  if (entry?.kind !== "units" || !entry.live || entry.status === "archived") return;
  const unit = JSON.parse(entry.live) as RecordData;
  if (unit.state !== "Архивный") return { id: entry.id, title: unit.title };
}

export function registrationUnits() {
  return publicEntries("units")
    .filter((entry) => entry.state !== "Архивный")
    .map(({ id, title, territory }) => ({ id, title, territory }))
    .sort((a, b) => a.title.localeCompare(b.title, "ru"));
}

export function save(kind: Collection, data: RecordData, owner: string | null, status: Moderation, actor: string | null, existing?: Stored) {
  const id = existing?.id ?? randomUUID();
  database().prepare(`INSERT INTO records (id,kind,owner,status,draft,live,updated)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,status=excluded.status,
    draft=excluded.draft,live=excluded.live,updated=excluded.updated`)
    .run(id, kind, owner, status, JSON.stringify(data), existing?.live ?? null, new Date().toISOString());
  log(actor, id, status);
  return id;
}

export function setStatus(entry: Stored, status: Moderation, user: User, detail: string) {
  if (status === "published" && entry.kind === "applications") throw new Error("Заявки доступны только координатору.");
  const live = status === "published" ? entry.draft : status === "archived" ? null : entry.live;
  database().prepare("UPDATE records SET status=?,live=?,updated=? WHERE id=?")
    .run(status, live, new Date().toISOString(), entry.id);
  log(user.id, entry.id, status, detail);
}

export function allowRate(key: string, maximum: number, windowMs: number) {
  const now = Date.now();
  const db = database();
  db.prepare("DELETE FROM rate WHERE reset <= ?").run(now);
  const row = db.prepare(`INSERT INTO rate (key,count,reset) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count`).get(key, now + windowMs);
  return Number(row?.count) <= maximum;
}

export function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}

export function authenticate(email: string, password: string): User | undefined {
  const account = database().prepare("SELECT id,email,role,unit,password FROM users WHERE email = ? AND disabled = 0").get(email) as (User & { password: string }) | undefined;
  const [salt, digest] = (account?.password ?? "eco-platform-invalid:" + "00".repeat(64)).split(":");
  const matches = timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(digest, "hex"));
  if (matches && account) return { id: account.id, email: account.email, unit: account.unit, role: account.role };
}

export function sessionFor(user: User) {
  const db = database();
  const token = randomBytes(32).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
  db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(hash(token), user.id, Date.now() + 8 * 60 * 60 * 1000);
  return token;
}

export function userFor(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return undefined;
  return database().prepare(`SELECT u.id,u.email,u.role,u.unit FROM users u JOIN sessions s ON s.user=u.id
    WHERE s.token=? AND s.expires>? AND u.disabled=0`).get(hash(token), Date.now()) as User | undefined;
}

export function closeSession(token?: string) {
  if (token) database().prepare("DELETE FROM sessions WHERE token=?").run(hash(token));
}

