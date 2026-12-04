"use client";

import { useMemo } from "react";
import ClientOpenStreetMap from "./ClientOpenStreetMap";
import type { Coordinates, Shape } from "@/lib/eco-model";
import type { MapArea, MapPoint } from "./OpenStreetMap";

export default function UnitMap({ id, title, coordinates, areas }: {
  id: string; title: string; coordinates?: Coordinates; areas: { id: string; label: string; polygons: Shape }[];
}) {
  const points = useMemo<MapPoint[]>(() => coordinates ? [{ id, label: title, coordinates, kind: "unit" }] : [], [id, title, coordinates]);
  const boundaries: MapArea[] = areas;
  return <div className="ea-map-frame ea-unit-map"><ClientOpenStreetMap region preview fitContent points={points} areas={boundaries} className="h-[370px]" /></div>;
}
