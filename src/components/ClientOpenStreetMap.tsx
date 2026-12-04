"use client";

import dynamic from "next/dynamic";

const OpenStreetMap = dynamic(() => import("./OpenStreetMap"), {
  ssr: false,
  loading: () => <div className="osm-map-loading">Загружаем карту…</div>,
});

export default OpenStreetMap;
