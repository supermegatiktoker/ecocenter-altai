import { connection } from "next/server";
import { Intro, EntryCards, Empty } from "@/components/EcoPublic";
import { labels } from "@/lib/eco-model";
import { publicEntries } from "@/lib/eco-store";

const kinds = ["units", "events", "news", "materials"] as const;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  await connection();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 120) : "";
  const lower = query.toLowerCase();
  const results = query ? kinds.map((kind) => ({
    kind, items: publicEntries(kind).filter((entry) => [entry.title, entry.description].some((value) => value.toLowerCase().includes(lower))),
  })).filter((group) => group.items.length > 0) : [];

  return <main className="ea-main"><Intro title="Поиск по сайту">Найдите отряд, мероприятие, новость или материал.</Intro>
    <div className="ea-content ea-container">
      <form className="ea-filters max-w-xl" action="/search"><label>Запрос<input name="q" maxLength={120} defaultValue={query} required /></label><button className="ea-btn">Найти</button></form>
      {query && !results.length && <Empty>По этому запросу ничего не найдено.</Empty>}
      <div className="ea-stack">{results.map(({ kind, items }) => <section key={kind}><h2>{labels[kind]}</h2><EntryCards items={items} kind={kind} /></section>)}</div>
    </div></main>;
}

