import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Intro, EntryCards } from "@/components/EcoPublic";
import { publicEntries } from "@/lib/eco-store";
import { asCollection, formatDate, labels } from "@/lib/eco-model";
import { publicRoster } from "@/lib/eco-profiles";
import NewsBody from "@/components/NewsBody";
import UnitMap from "@/components/UnitMap";
import UnitRoster from "@/components/UnitRoster";
import CleanupPhotos from "@/components/CleanupPhotos";

export default async function EntryPage({ params }: PageProps<"/[section]/[id]">) {
  const { section, id } = await params;
  const kind = asCollection(section);
  if (!kind || !["units", "events", "results", "materials", "news"].includes(kind)) notFound();
  await connection();
  const entry = publicEntries(kind).find((item) => item.id === id);
  if (!entry) notFound();
  const unit = entry.unit && publicEntries("units").find((item) => item.id === entry.unit);
  const events = kind === "units" ? publicEntries("events").filter((item) => item.unit === id) : [];
  const results = kind === "units" || kind === "events" ? publicEntries("results").filter((item) => kind === "units" ? item.unit === id : item.event === id) : [];
  const zones = kind === "units" ? publicEntries("zones").filter((item) => item.unit === id) : [];
  const boundaries = zones.flatMap((zone) => zone.polygons ? [{ id: zone.id, label: zone.title, polygons: zone.polygons }] : []);
  return <main className="ea-main"><Intro title={entry.title}>{[entry.territory, entry.category, formatDate(entry.date)].filter(Boolean).join(" · ")}</Intro>
    <div className="ea-container ea-content ea-stack">
      <Link className="ea-arrow-link" href={`/${kind}`}>← {labels[kind]}</Link>
      <article className="ea-panel">
        {entry.image && <Image className="ea-detail-image" src={`/api/files/${entry.image}`} width={1000} height={450} alt={entry.title} unoptimized />}
        {entry.state && <p className="ea-tag">{entry.state}</p>}
        {kind === "units" && <h2>Об отряде</h2>}
        {kind === "news" ? <NewsBody text={entry.description} rich={entry.format === "rich"} /> : <p className="ea-prose">{entry.description}</p>}
        {entry.cleanup && <section className="ea-stack" aria-label="Фотографии уборки">
          <p>Уборка прошла {formatDate(entry.cleanup.date)} · {entry.cleanup.place}</p>
          <CleanupPhotos cleanup={entry.cleanup} />
          <Link className="ea-arrow-link" href={`/map?city=${entry.cleanup.city}&unit=${entry.cleanup.unit}`}>На карте города ↗</Link>
        </section>}
        {entry.address && <p>Место проведения — {entry.address}</p>}
        {entry.time && <p>Время — {entry.time}{entry.endTime && "–" + entry.endTime}</p>}
        {entry.organization && <p>Организация — {entry.organization}</p>}
        {entry.year && <p>Год создания — {entry.year}</p>}
        {entry.quantity != null && <p>{entry.quantity} {entry.measure}</p>}
        {entry.contact && <p>Контакт — {entry.contact}</p>}
        {unit && <p><Link className="ea-arrow-link" href={`/units/${unit.id}`}>{unit.title} ↗</Link></p>}
        {entry.document && <a className="ea-btn ea-btn-line" href={`/api/files/${entry.document}`}>Скачать PDF ↓</a>}
        {kind === "units" && <p><Link className="ea-arrow-link" href={`/map?unit=${id}`}>Территория на карте ↗</Link></p>}
        {kind === "units" && <p className="ea-meta">Обновлено {formatDate(entry.updated)}</p>}
      </article>
      {kind === "units" && <div className="ea-two">
        <section className="ea-panel ea-stack">
          <h2>Расположение и территория</h2>
          {entry.territory && <p>{entry.territory}</p>}
          {(entry.coordinates || boundaries.length > 0) && <UnitMap id={id} title={entry.title} coordinates={entry.coordinates} areas={boundaries} />}
          {boundaries.length ? <ul className="ea-zone-list">{boundaries.map((area) => <li key={area.id}>{area.label}</li>)}</ul> : <p>Границы зоны ответственности пока не опубликованы.</p>}
        </section>
        <section className="ea-panel ea-stack"><h2>Состав отряда</h2><UnitRoster people={publicRoster(id)} /></section>
      </div>}
      {events.length > 0 && <section><h2>Мероприятия</h2><EntryCards items={events} kind="events" /></section>}
      {results.length > 0 && <section><h2>Результаты</h2><EntryCards items={results} kind="results" /></section>}
    </div>
  </main>;
}

