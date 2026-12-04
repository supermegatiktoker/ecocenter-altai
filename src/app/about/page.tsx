import Link from "next/link";
import { connection } from "next/server";
import { Intro } from "@/components/EcoPublic";
import { directions } from "@/lib/eco-model";
import { siteCopy } from "@/lib/eco-site";

export default async function AboutPage() {
  await connection();
  return <main className="ea-main"><Intro title="О проекте">ЭкоЦентр Алтая объединяет экологические отряды Алтайского края в региональную сеть.</Intro>
    <div className="ea-container ea-content ea-two">
      <div className="ea-stack"><section className="ea-panel"><h2>Миссия</h2><p>{siteCopy().mission}</p></section>
      <section className="ea-panel"><h2>Как работает сеть</h2><p>Отряды сохраняют свои названия, состав и самостоятельность. Региональный координатор помогает распределять зоны ответственности, согласовывать совместные мероприятия и проверять данные перед публикацией.</p><p>Карта связывает территории, команды, мероприятия и подтверждённые результаты. Библиотека собирает материалы для мониторинга, просвещения и работы с добровольцами.</p></section>
      <section className="ea-panel"><h2>Команда проекта</h2><p>В проекте участвуют экологические отряды и их руководители, региональный координатор и редакторы. Руководители ведут работу на местах, координатор помогает командам взаимодействовать, редакторы проверяют публикации.</p><Link className="ea-arrow-link" href="/contacts">Связаться с проектом ↗</Link></section></div>
      <aside className="ea-panel"><h2>Направления</h2><ul className="list-disc pl-5 space-y-3">{directions.map((direction) => <li key={direction}>{direction}</li>)}</ul><p><Link className="ea-arrow-link" href="/units">Открыть реестр отрядов ↗</Link></p></aside>
    </div></main>;
}

