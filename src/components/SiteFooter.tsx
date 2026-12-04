import Link from "next/link";

export default function SiteFooter() {
  return <footer className="site-footer"><div className="site-footer__inner">
    <p className="site-footer__brand">Второе дыхание</p>
    <nav aria-label="Навигация в подвале" className="site-footer__links"><Link href="/map">Экокарта</Link><Link href="/map/report">Сообщить о проблеме</Link><Link href="/privacy">Политика конфиденциальности</Link></nav>
    <p className="site-footer__note">Тестовая версия проекта</p>
  </div></footer>;
}
