import Link from "next/link";
import { connection } from "next/server";
import { publicEntries } from "@/lib/eco-store";
import { directions } from "@/lib/eco-model";
import { Empty, EntryCards } from "@/components/EcoPublic";
import EcoMark from "@/components/EcoMark";
import Reveal from "@/components/Reveal";
import CityCleanupMap from "@/components/CityCleanupMap";
import { readMap } from "@/lib/eco-map-data";
import { siteCopy } from "@/lib/eco-site";

const directionText = [
  "Наблюдаем за состоянием природных объектов и собираем сопоставимые данные.",
  "Делимся знаниями о природе края с жителями, школами и командами.",
  "Проводим уборки, акции и другие практические мероприятия.",
  "Помогаем восстанавливать природные и общественные пространства.",
  "Координируем команды и вовлекаем новых участников.",
];
const symbols = ["◎", "◇", "✦", "⌁", "✣"];

export default async function Home() {
  await connection();
  const copy = siteCopy();
  const units = publicEntries("units");
  const events = publicEntries("events");
  const results = publicEntries("results");
  const completed = events.filter((item) => item.state === "Завершено");
  const territories = new Set(units.flatMap((item) => item.territory ? [item.territory] : []));
  return <main className="ea-main">
    <section className="ea-hero">
      <div className="ea-container ea-hero-inner">
        <p className="ea-kicker"><span /> Алтайский край</p>
        <h1><span>ЭкоЦентр</span>{" "}<em>Алтая</em></h1>
        <p className="ea-hero-lead">{copy.homeLead}</p>
        <div className="ea-actions"><Link href="/map" className="ea-btn ea-btn-lime">Открыть карту <span aria-hidden="true">↗</span></Link><Link href="/units" className="ea-btn ea-btn-glass">Найти отряд <span aria-hidden="true">→</span></Link></div>
        <div className="ea-hero-edge">
          <a className="ea-scroll-link" href="#project"><span aria-hidden="true">↓</span> О проекте</a>
          <span className="ea-hero-caption">Панорама Барнаула</span>
        </div>
      </div>
      <div className="ea-contours" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
    </section>
    <dl className="ea-container ea-stat-grid">
      {[[units.filter((item) => item.state !== "Архивный").length, "Подключённых отрядов"], [territories.size, "Территорий"], [completed.length, "Завершённых мероприятий"], [results.length, "Опубликованных результатов"]].map(([value, name]) =>
        <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
    </dl>
    <section id="project" className="ea-section ea-container"><div className="ea-project">
      <Reveal><p className="ea-kicker"><span /> О проекте</p><h2>Одна сеть.<br />Много команд.</h2></Reveal>
      <Reveal delay={90}><p className="ea-lead">{copy.network}</p><Link className="ea-arrow-link" href="/about">Как устроен проект <span aria-hidden="true">↗</span></Link></Reveal>
    </div></section>
    <section className="ea-container"><Reveal className="ea-map-feature">
      <div><p className="ea-kicker"><span /> Интерактивная карта</p><h2>Что происходит<br />рядом с вами</h2><p>Найдите свой город и посмотрите, где работают отряды и проходят уборки.</p>
        <Link className="ea-btn ea-btn-lime" href="/map">Перейти к карте <span aria-hidden="true">↗</span></Link></div>
      <CityCleanupMap data={readMap()} preview />
    </Reveal></section>
    <section className="ea-section ea-container">
      <Reveal className="ea-section-head"><div><p className="ea-kicker"><span /> Сеть проекта</p><h2>Экологические отряды</h2></div><Link className="ea-arrow-link" href="/units">Весь реестр <span aria-hidden="true">↗</span></Link></Reveal>
      {units.length ? <EntryCards items={units.slice(0, 3)} kind="units" /> : <Empty>Карточки отрядов появятся после проверки координатором. <Link href="/contacts">Подать заявку ↗</Link></Empty>}
    </section>
    <section className="ea-section ea-tint"><div className="ea-container">
      <Reveal><p className="ea-kicker"><span /> Направления</p><h2>Чем занимаются команды</h2></Reveal>
      <div className="ea-directions">{directions.map((title, index) => <Reveal className="ea-direction" key={title} delay={index * 55}><span aria-hidden="true">{symbols[index]}</span><h3>{title}</h3><p>{directionText[index]}</p></Reveal>)}</div>
    </div></section>
    <section className="ea-section ea-container">
      <Reveal className="ea-section-head"><div><p className="ea-kicker"><span /> Календарь сети</p><h2>Последние мероприятия</h2></div><Link className="ea-arrow-link" href="/events">Все мероприятия <span aria-hidden="true">↗</span></Link></Reveal>
      {events.length ? <EntryCards items={events.slice(0, 3)} kind="events" /> : <Empty>Опубликованных мероприятий пока нет.</Empty>}
      <Reveal className="ea-quick ea-quick-pair"><Link href="/results"><b>Результаты работы</b><span>Подтверждённые отчёты отрядов</span><i aria-hidden="true">↗</i></Link><Link href="/news"><b>Новости проекта</b><span>Публикации и обновления</span><i aria-hidden="true">↗</i></Link></Reveal>
    </section>
    <section className="ea-container ea-section-last"><Reveal className="ea-join"><EcoMark /><div><h2>Есть свой экоотряд?</h2><p>Расскажите о команде и территории, на которой вы работаете.</p></div><Link className="ea-btn ea-btn-lime" href="/contacts">Подать заявку <span aria-hidden="true">↗</span></Link></Reveal></section>
  </main>;
}
