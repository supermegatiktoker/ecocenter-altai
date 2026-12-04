import Link from "next/link";
import { Suspense } from "react";
import EcoMark from "./EcoMark";
import EcoMobileNav, { EcoNavLinks } from "./EcoMobileNav";

export const navigation = [
  ["/about", "О проекте"], ["/map", "Карта"], ["/units", "Экоотряды"],
  ["/events", "Мероприятия"], ["/news", "Новости"],
];
const mobileNavigation = [...navigation, ["/contacts", "Участие"], ["/search", "Поиск"]];

function Brand() {
  return <Link className="ea-brand" href="/" aria-label="ЭкоЦентр Алтая, главная"><EcoMark /><span>ЭкоЦентр<small>АЛТАЯ</small></span></Link>;
}

export function EcoHeader() {
  return <header className="ea-header"><div className="ea-container ea-header-inner">
    <Brand />
    <nav className="ea-desktop-nav" aria-label="Основная навигация">
      <Suspense fallback={navigation.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}>
        <EcoNavLinks links={navigation} />
      </Suspense>
    </nav>
    <div className="ea-header-tools"><Link className="ea-btn ea-btn-small ea-header-action" href="/contacts">Присоединиться <span aria-hidden="true">↗</span></Link>
      <Link className="ea-btn ea-btn-line ea-btn-small" href="/account">Войти</Link>
      <EcoMobileNav links={mobileNavigation} />
    </div>
  </div></header>;
}

export function EcoFooter() {
  return <footer className="ea-footer"><div className="ea-container">
    <div className="ea-footer-grid"><div><Brand /><p>Региональная сеть экологических отрядов Алтайского края.</p></div>
      <nav aria-label="Разделы проекта">{navigation.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}</nav>
      <nav aria-label="Связь и документы"><Link href="/contacts">Контакты и участие</Link><Link href="/search">Поиск по сайту</Link><Link href="/privacy">Конфиденциальность</Link><Link href="/map/observations">Наблюдения Барнаула</Link></nav>
    </div><div className="ea-footer-bottom"><span>ЭкоЦентр Алтая</span><span>Алтайский край, Россия</span></div>
  </div></footer>;
}

