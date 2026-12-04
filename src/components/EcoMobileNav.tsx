"use client";

import { Suspense, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function EcoNavLinks({ links, onNavigate }: { links: string[][]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return links.map(([href, label]) => {
    const active = pathname === href || pathname.startsWith(href + "/");
    return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={onNavigate}>{label}</Link>;
  });
}

export default function EcoMobileNav({ links }: { links: string[][] }) {
  const details = useRef<HTMLDetailsElement>(null);
  const close = () => { if (details.current) details.current.open = false; };
  return <details className="ea-mobile-nav" ref={details} onKeyDown={(event) => {
    if (event.key === "Escape" && details.current?.open) {
      close();
      details.current.querySelector("summary")?.focus();
    }
  }}>
    <summary>Меню</summary><nav aria-label="Меню сайта">
      <Suspense fallback={links.map(([href, label]) => <Link key={href} href={href} onClick={close}>{label}</Link>)}>
        <EcoNavLinks links={links} onNavigate={close} />
      </Suspense>
    </nav>
  </details>;
}

