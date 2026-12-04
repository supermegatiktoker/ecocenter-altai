import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, canWrite } from "@/lib/eco-access";
import { records } from "@/lib/eco-store";
import { labels, type Entry, type RecordData } from "@/lib/eco-model";
import { EntryEditor } from "@/components/EcoAdminForms";
import { Empty, Intro } from "@/components/EcoPublic";

const tabs = ["events", "results"] as const;

export default async function TeamContent({ searchParams }: PageProps<"/account/team-content">) {
  const user = await currentUser();
  if (user?.role !== "leader" || !user.unit) redirect("/account");
  const search = await searchParams;
  const kind = search.section === "results" ? "results" : "events";
  const activeRows = records(kind).filter((entry) => canWrite(user, kind, entry));
  const selected = activeRows.find((entry) => entry.id === search.edit);
  const entry = selected && { ...JSON.parse(selected.draft) as RecordData, id: selected.id, updated: selected.updated };
  const events: Entry[] = records("events").filter((entry) => entry.owner === user.unit).map((entry) => ({
    ...JSON.parse(entry.draft) as RecordData, id: entry.id, updated: entry.updated,
  }));
  const base = "/account/team-content?section=" + kind;
  return <main className="ea-main"><Intro title="Материалы отряда">Подготовьте мероприятие или результат работы и отправьте его на проверку.</Intro>
    <div className="ea-container ea-content">
      <Link className="ea-arrow-link mb-4" href="/account">← В личный кабинет</Link>
      <nav className="ea-tabs" aria-label="Разделы материалов">{tabs.map((tab) =>
        <Link key={tab} href={"/account/team-content?section=" + tab} aria-current={tab === kind ? "page" : undefined}>{labels[tab]}</Link>)}</nav>
      <div className="ea-two"><section className="ea-panel"><h2>{labels[kind]}</h2>
        {activeRows.length ? activeRows.map((item) => <div className="ea-admin-row" key={item.id}>
          <Link className="ea-arrow-link" href={base + "&edit=" + item.id}>{(JSON.parse(item.draft) as RecordData).title}</Link>
        </div>) : <Empty>В разделе пока нет записей.</Empty>}
        <p><Link className="ea-arrow-link" href={base}>+ Новая запись</Link></p>
      </section><section className="ea-panel"><h2>{entry ? "Редактирование" : "Новая запись"}</h2>
        <EntryEditor key={entry?.id ?? kind} kind={kind} entry={entry} reviewer={false} events={events} units={[]} boundaries={[]} />
      </section></div>
    </div></main>;
}
