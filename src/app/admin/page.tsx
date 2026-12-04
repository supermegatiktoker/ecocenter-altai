import Link from "next/link";
import { redirect } from "next/navigation";
import { Intro, Empty } from "@/components/EcoPublic";
import { EntryEditor, ModerationForm } from "@/components/EcoAdminForms";
import AccountDirectory from "@/components/AccountDirectory";
import NewsEditor from "@/components/NewsEditor";
import SiteCopyForm from "@/components/SiteCopyForm";
import { siteCopy, siteFields } from "@/lib/eco-site";
import { asCollection, collections, formatDate, isStaff, labels, type Entry, type RecordData } from "@/lib/eco-model";
import { canReview, canWrite, currentUser } from "@/lib/eco-access";
import { database, publicEntries, records, type Stored } from "@/lib/eco-store";
import { logout } from "./actions";

const statusNames: Record<string, string> = { draft: "Черновик", review: "На проверке", changes: "На доработке", rejected: "Отклонено", published: "Опубликовано", archived: "Архив" };

function decode(entry: Stored): Entry {
  return { ...JSON.parse(entry.draft) as RecordData, id: entry.id, updated: entry.updated };
}

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const user = await currentUser();
  if (!user) redirect("/staff/sign-in");
  if (!isStaff(user.role)) redirect("/account");

  const search = await searchParams;
  const tabs = collections.filter((kind) => canReview(user.role, kind));
  const candidate = typeof search.section === "string" ? asCollection(search.section) : undefined;
  const kind = candidate && tabs.includes(candidate) ? candidate : tabs[0];
  const reviewer = !!kind && canReview(user.role, kind);
  const mayManage = user.role === "admin";
  const showAccounts = mayManage && search.section === "accounts";
  const showSite = mayManage && search.section === "site";
  const showOverview = mayManage && (!search.section || search.section === "overview");
  const base = "/admin?section=" + kind;
  const activeRows = kind ? records(kind).filter((entry) => reviewer || canWrite(user, kind, entry)) : [];
  const selected = activeRows.find((entry) => entry.id === search.edit);
  const selectedData = selected && decode(selected);
  const units = mayManage ? records("units").map(decode) : [];
  const events = mayManage ? records("events").map(decode) : [];
  const boundaries = mayManage ? publicEntries("municipalities") : [];
  const cleanupUnits = kind === "news" ? publicEntries("units").map(({ id,title,territory }) => ({ id,title,territory })) : [];
  const copy = showSite ? siteCopy() : undefined;
  const history = selected ? database().prepare("SELECT action,detail,at FROM audit WHERE record=? ORDER BY seq DESC LIMIT 20").all(selected.id) : [];
  const pending = showOverview ? tabs.reduce((count, item) => count + records(item).filter((entry) => entry.status === "review").length, 0) : 0;
  const insights = showOverview ? database().prepare("SELECT record,action,detail,at FROM audit ORDER BY seq DESC LIMIT 20").all() : [];
  return <main className="ea-main"><Intro title={mayManage ? "Панель сисадмина" : "Кабинет SMM"}>{user.email}</Intro>
    <div className="ea-container ea-content">
      <div className="ea-section-head"><div className="ea-actions"><Link className="ea-arrow-link" href="/map">К карте ↗</Link>
        <Link className="ea-arrow-link" href="/news">Новости ↗</Link>{mayManage && <Link className="ea-arrow-link" href="/admin/observations">Демо-обращения Барнаула ↗</Link>}</div>
        <form action={logout}><button className="ea-btn ea-btn-line">Выйти</button></form></div>
      <nav className="ea-tabs" aria-label="Разделы кабинета">
        {mayManage && <Link href="/admin?section=overview" aria-current={showOverview ? "page" : undefined}>Обзор</Link>}
        {tabs.map((item) => <Link key={item} href={`/admin?section=${item}`} aria-current={!showOverview && !showAccounts && !showSite && item === kind ? "page" : undefined}>{labels[item]}</Link>)}
        {mayManage && <Link href="/admin?section=accounts" aria-current={showAccounts ? "page" : undefined}>Пользователи</Link>}
        {mayManage && <Link href="/admin?section=site" aria-current={showSite ? "page" : undefined}>Настройки сайта</Link>}
      </nav>
      {showOverview ? <div className="ea-two"><section className="ea-panel"><h2>Сводка</h2><p>Записей на проверке — {pending}</p>
        <p>Активных отрядов — {publicEntries("units").filter((item) => item.state === "Активен").length}</p>
        <p>Опубликованных зон — {publicEntries("zones").length}</p>
        <p>Опубликованных мероприятий — {publicEntries("events").length}</p>
        <p>Опубликованных результатов — {publicEntries("results").length}</p></section>
        <section className="ea-panel"><h2>Последние изменения</h2>{insights.length ? insights.map((item, index) =>
          <div className="ea-admin-row" key={index}><span>{statusNames[String(item.action)] ?? "Изменение"} · {formatDate(String(item.at))}</span>{item.detail && <p>{String(item.detail)}</p>}</div>) : <Empty>Изменений пока нет.</Empty>}</section></div>
        : copy ? <section className="ea-panel max-w-3xl"><h2>Публичные страницы</h2><SiteCopyForm fields={siteFields.map(([key,label]) => ({ key,label,value:copy[key] }))} /></section>
        : showAccounts ? <AccountDirectory units={units} search={search} adminId={user.id} />
        : kind && <div className={kind === "news" ? "ea-two ea-editor-layout" : "ea-two"}>
          <section className="ea-panel"><h2>{labels[kind]}</h2>
            {activeRows.length ? activeRows.map((entry) => { const data = decode(entry); return <div key={entry.id} className="ea-admin-row">
              <Link className="ea-arrow-link" href={base + "&edit=" + entry.id}>{data.title}</Link><span className="ea-tag">{statusNames[entry.status]}{entry.live && entry.status !== "published" ? " · есть опубликованная версия" : ""}</span>
              {kind === "zones" && data.unit && <span className="ea-meta">{units.find((unit) => unit.id === data.unit)?.title}</span>}
            </div>; }) : <Empty>В разделе пока нет записей.</Empty>}
            {canWrite(user, kind) && <p><Link className="ea-arrow-link" href={base}>+ Новая запись</Link></p>}
          </section>
          <div className="ea-stack">
            {(selected ? canWrite(user, kind, selected) : canWrite(user, kind)) &&
              <section className="ea-panel"><h2>{kind === "news" ? "Редактор новостей" : selected ? "Редактирование" : "Новая запись"}</h2>
                {kind === "news" && selected && search.saved === "1" && <p className="ea-feedback-ok" role="status">{selected.live ? "Новость опубликована." : "Черновик сохранён."}</p>}
                {kind === "zones" && selected && search.saved === "1" && <p className="ea-feedback-ok" role="status">{selected.live ? "Зона добавлена на карту." : "Черновик зоны сохранён."}</p>}
                {kind === "news" ? <NewsEditor key={selected?.id ?? kind} entry={selectedData} published={!!selected?.live} units={cleanupUnits} /> :
                  <EntryEditor key={selected?.id ?? kind} kind={kind} entry={selectedData} reviewer={reviewer} units={units} events={events} boundaries={boundaries} />}</section>}
            {kind !== "news" && selected && selectedData && <section className="ea-panel"><h2>{selectedData.title}</h2><p className="ea-prose">{selectedData.description}</p>
              {kind === "applications" && <p>{selectedData.category} · {selectedData.territory} · {selectedData.contact}</p>}
              {selectedData.image && <p><a className="ea-arrow-link" href={`/api/files/${selectedData.image}`}>Открыть изображение ↗</a></p>}
              {selectedData.document && <p><a className="ea-arrow-link" href={`/api/files/${selectedData.document}`}>Скачать документ ↓</a></p>}
              {reviewer && <ModerationForm key={selected.id} id={selected.id} kind={kind} />}
              {history.length > 0 && <details className="mt-4"><summary>История изменений</summary>{history.map((item, index) => <p key={index}>{formatDate(String(item.at))} · {statusNames[String(item.action)] ?? String(item.action)}{item.detail && " · " + String(item.detail)}</p>)}</details>}
            </section>}
          </div>
        </div>}
    </div>
  </main>;
}
