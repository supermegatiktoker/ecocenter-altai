import type { Metadata } from "next";
import "@fontsource/nunito-sans/400.css";
import "@fontsource/nunito-sans/600.css";
import "@fontsource/nunito-sans/700.css";
import "@fontsource/nunito-sans/800.css";
import "@fontsource/comfortaa/700.css";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "./globals.css";
import "./eco-platform.css";
import { EcoHeader, EcoFooter } from "@/components/EcoShell";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: { default: "ЭкоЦентр Алтая", template: "%s | ЭкоЦентр Алтая" },
  description: "Карта, экологические отряды и мероприятия Алтайского края.",
  icons: { icon: "/eco-mark.svg", apple: "/eco-mark.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="ru" data-theme="light"><body><a className="ea-skip" href="#content">К содержанию</a><EcoHeader />
    <div id="content"><Suspense fallback={<div className="ea-container ea-content" role="status">Загружаем раздел…</div>}>{children}</Suspense></div><EcoFooter /></body></html>;
}
