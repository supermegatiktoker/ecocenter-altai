import { connection } from "next/server";
import { notFound } from "next/navigation";
import { EntryCards, Empty, Intro } from "@/components/EcoPublic";
import { publicEntries } from "@/lib/eco-store";
import { labels } from "@/lib/eco-model";
import EventCalendar from "@/components/EventCalendar";

const descriptions = {
  units: "Реестр экологических отрядов Алтайского края.",
  events: "Акции, субботники и встречи экологических отрядов.",
  materials: "Рекомендации и инструкции для команд и жителей.",
  news: "Обновления проекта и экологических отрядов.",
  results: "Подтверждённые результаты работы экологических отрядов.",
};

export default async function Directory({ params, searchParams }: PageProps<"/[section]">) {
  const { section } = await params;
  if (!Object.hasOwn(descriptions, section)) notFound();
  await connection();
  const kind = section as keyof typeof descriptions;
  const input = await searchParams;
  const field = (key: string) => typeof input[key] === "string" ? input[key] : "";
  const q = field("q"), category = field("category"), territory = field("territory"), organizer = field("unit"), month = field("month"), state = field("state");
  const all = publicEntries(kind);
  const units = kind === "events" ? publicEntries("units") : [];
  const items = all.filter((entry) =>
    (!q || [entry.title, entry.description].some((value) => value.toLowerCase().includes(q.trim().toLowerCase()))) &&
    (!category || entry.category === category) && (!territory || entry.territory === territory) &&
    (!organizer || entry.unit === organizer) && (!month || entry.date?.startsWith(month)) && (!state || entry.state === state));
  if (kind === "events") items.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
  const options = (key: "category" | "territory" | "state") => [...new Set(all.map((entry) => entry[key]).filter((item): item is string => !!item))].sort();
  const label = kind === "units" ? "Экологические отряды" : labels[kind];
  return <main className="ea-main"><Intro title={label}>{descriptions[kind]}</Intro>
    <section className="ea-container ea-content">
      <form className="ea-filters" action={`/${kind}`}>
        <label>Поиск<input name="q" defaultValue={q} placeholder="Название или описание" /></label>
        {(kind === "units" || kind === "events") && <label>Территория<select name="territory" defaultValue={territory}><option value="">Все территории</option>{options("territory").map((item) => <option key={item}>{item}</option>)}</select></label>}
        <label>{kind === "units" || kind === "events" ? "Направление" : "Категория"}<select name="category" defaultValue={category}><option value="">Все категории</option>{options("category").map((item) => <option key={item}>{item}</option>)}</select></label>
        {kind === "events" && <><label>Отряд<select name="unit" defaultValue={organizer}><option value="">Все отряды</option>{units.map((unit) => <option value={unit.id} key={unit.id}>{unit.title}</option>)}</select></label>
          <label>Месяц<input type="month" name="month" defaultValue={month} /></label>
          <label>Статус<select name="state" defaultValue={state}><option value="">Все статусы</option>{options("state").map((item) => <option key={item}>{item}</option>)}</select></label></>}
        <button className="ea-btn">Найти</button>
      </form>
      {items.length ? <EntryCards items={items} kind={kind} /> : <Empty>{all.length ? "Записи по этим условиям не найдены." : "Пока нет опубликованных записей."}</Empty>}
      {kind === "events" && <EventCalendar events={items} />}
    </section>
  </main>;
}

