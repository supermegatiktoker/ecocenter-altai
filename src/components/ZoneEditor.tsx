"use client";

import { useCallback, useMemo, useState } from "react";
import ClientOpenStreetMap from "./ClientOpenStreetMap";
import type { MapArea, MapPoint } from "./OpenStreetMap";
import type { Coordinates, Shape } from "@/lib/eco-model";
import { parseShape } from "@/lib/eco-geometry";

type Mode = "move" | "draw" | "geometry";
type Preset = { id: string; title: string; polygons?: Shape };
const toGeoJson = (shape?: Shape) => shape ? JSON.stringify({ type: "MultiPolygon", coordinates: shape }) : "";

export default function ZoneEditor({ shape, editable, presets = [] }: {
  shape?: Shape;
  editable: boolean;
  presets?: Preset[];
}) {
  const saved = toGeoJson(shape);
  const [boundary, setBoundary] = useState(saved);
  const [mode, setMode] = useState<Mode>(editable ? (shape ? "move" : "draw") : "geometry");
  const [viewport, setViewport] = useState(0);
  const [vertices, setVertices] = useState<Coordinates[]>([]);
  const add = useCallback((point: Coordinates) => {
    const [longitude, latitude] = point;
    setVertices((previous) => [...previous, [Number(longitude.toFixed(7)), Number(latitude.toFixed(7))]]);
  }, []);
  const move = useCallback((next: Shape) => setBoundary(toGeoJson(next)), []);
  const drawn = useMemo(() => vertices.length > 2 ? JSON.stringify({ type: "Polygon", coordinates: [[...vertices, vertices[0]]] }) : "", [vertices]);
  const geometry = mode === "draw" ? drawn : boundary;
  const points = useMemo<MapPoint[]>(() => mode === "draw" ? vertices.map((coordinates, index) => ({ id: String(index), coordinates, kind: "vertex" })) : [], [mode, vertices]);
  const areas = useMemo<MapArea[]>(() => {
    if (!geometry) return [];
    try { return [{ id: "preview", polygons: parseShape(geometry), label: "Зона ответственности", onMove: mode === "move" ? move : undefined }]; }
    catch { return []; }
  }, [geometry, mode, move]);

  function changeMode(next: Mode) {
    if (mode === next) return;
    if (mode === "draw" && drawn) setBoundary(drawn);
    if (next === "draw") {
      const current = areas[0]?.polygons;
      setVertices(current?.length === 1 && current[0].length === 1 ? current[0][0].slice(0, -1) : []);
    }
    setMode(next);
  }

  function replaceBoundary(next: string) {
    setBoundary(next);
    setViewport((previous) => previous + 1);
    setMode("move");
  }

  return <div className="ea-stack">
    {editable && <>
      {presets.some((item) => item.polygons) && <label>Муниципальный контур<select value="" onChange={(event) => {
        const preset = presets.find((item) => item.id === event.target.value);
        if (preset?.polygons) replaceBoundary(toGeoJson(preset.polygons));
      }}>
        <option value="">Загрузить готовый контур</option>
        {presets.filter((item) => item.polygons).map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
      </select></label>}
      <div className="ea-actions">
        <button className="ea-btn ea-btn-line" type="button" onClick={() => changeMode("move")} aria-pressed={mode === "move"} disabled={mode !== "move" && !areas.length}>Переместить</button>
        <button className="ea-btn ea-btn-line" type="button" onClick={() => changeMode("draw")} aria-pressed={mode === "draw"}>Рисовать контур</button>
        <button className="ea-btn ea-btn-line" type="button" onClick={() => changeMode("geometry")} aria-pressed={mode === "geometry"}>GeoJSON</button>
      </div>
    </>}
    {mode === "geometry" ? <label>Границы GeoJSON<textarea rows={4} name="boundary" value={boundary} onChange={(event) => setBoundary(event.target.value)} placeholder="Polygon или MultiPolygon" /></label> :
      <>
        <input type="hidden" name="boundary" value={geometry} />
        {mode === "move" ? <p>Потяните за значок ✥. Весь контур переместится вместе с ним.</p> :
          <p>Нажмите на карту, чтобы добавить вершину. Для полигона нужны минимум три разные точки.</p>}
        <div className="ea-map-frame ea-unit-map"><ClientOpenStreetMap key={viewport} region points={points} areas={areas}
          fitContent={mode === "move" ? "initial" : false} selectable={mode === "draw"} onSelect={add} className="h-[420px]" /></div>
        {mode === "move" && saved && geometry !== saved && <button type="button" className="ea-btn ea-btn-line" onClick={() => replaceBoundary(saved)}>Вернуть сохранённый контур</button>}
        {mode === "draw" && <>
          {vertices.map((vertex, index) => <div className="ea-form-grid" key={index}>
            <label>Долгота вершины {index + 1}<input type="number" step="any" value={vertex[0]} onChange={(event) => {
              const value = Number(event.target.value);
              setVertices((rows) => rows.map((point, i) => i === index ? [value, point[1]] : point));
            }} /></label>
            <label>Широта вершины {index + 1}<input type="number" step="any" value={vertex[1]} onChange={(event) => {
              const value = Number(event.target.value);
              setVertices((rows) => rows.map((point, i) => i === index ? [point[0], value] : point));
            }} /></label>
            <button type="button" className="ea-btn ea-btn-line self-end" onClick={() => setVertices((rows) => rows.filter((_, i) => i !== index))}>Удалить вершину</button>
          </div>)}
          <button type="button" className="ea-btn ea-btn-line" disabled={!vertices.length} onClick={() => setVertices([])}>Очистить контур</button>
        </>}
      </>}
  </div>;
}
