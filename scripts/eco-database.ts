import { randomUUID } from "node:crypto";
import { backup, DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { database, log, passwordHash, transaction } from "../src/lib/eco-store.ts";

const [command, arg] = process.argv.slice(2);
if (command === "admin") {
  const email = (arg || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Укажите email администратора.");
  let password = "";
  if (process.stdin.isTTY) {
    const input = createInterface({ input: process.stdin, terminal: true });
    process.stdout.write("Пароль администратора (ввод скрыт): ");
    try { password = await input.question(""); } finally { input.close(); process.stdout.write("\n"); }
  } else {
    for await (const chunk of process.stdin) password += String(chunk);
    password = password.replace(/\r?\n$/, "");
  }
  if (password.length < 12 || password.length > 200) throw new Error("Пароль должен содержать от 12 до 200 символов.");
  transaction(() => {
    const db = database();
    if (db.prepare("SELECT 1 FROM users WHERE role='admin'").get()) throw new Error("Первый администратор уже создан. Управляйте учётными записями через кабинет.");
    const id = randomUUID();
    db.prepare("INSERT INTO users (id,email,password,role) VALUES (?,?,?,'admin')").run(id, email, passwordHash(password));
    log(id, id, "account-created", "admin");
  });
  console.log("Администратор создан.");
} else if (command === "backup" && arg) {
  const target = resolve(arg);
  if (existsSync(target)) throw new Error("Архив с таким именем уже существует.");
  await backup(database(), target);
  console.log("Копия SQLite сохранена.");
} else if (command === "check" && arg) {
  const path = resolve(arg);
  if (!existsSync(path)) throw new Error("Файл не найден.");
  const db = new DatabaseSync(path, { readOnly: true });
  const result = db.prepare("PRAGMA integrity_check").get();
  db.close();
  if (result?.integrity_check !== "ok") throw new Error("Проверка целостности не пройдена.");
  console.log("Проверка целостности SQLite пройдена.");
} else {
  throw new Error("Команды: admin <email>, backup <file>, check <file>.");
}

