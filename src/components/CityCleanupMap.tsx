"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { cities, cleanupCutoff, cleanupPeriods, findCity, insideCity } from "@/lib/eco-cities";
import { formatDate } from "@/lib/eco-model";
import type { readMap } from "@/lib/eco-map-data";
import type { MapPoint } from "./OpenStreetMap";
import ClientOpenStreetMap from "./ClientOpenStreetMap";
import CleanupPhotos from "./CleanupPhotos";
import NewsBody from "./NewsBody";
import UnitRoster from "./UnitRoster";

type MapData = ReturnType<typeof readMap>;
type CityUnit = MapData["units"][number];
type CleanupStory = MapData["cleanups"][number];
type Selection = { kind: "unit"; id: string } | { kind: "cleanup"; id: string };

export default function CityCleanupMap({ data, initialCity, initialUnit, preview = false }: {
  data: MapData; initialCity?: string; initialUnit?: string; preview?: boolean;
}) {
  const givenUnit = data.units.find((item) => item.id === initialUnit);
  const cityStart = findCity(initialCity)?.id ?? givenUnit?.city ?? cities[0].id;
  const [cityId, setCityId] = useState(cityStart);
  const [unit, setUnit] = useState(givenUnit?.city === cityStart ? givenUnit.id : "");
  const [showZones, setShowZones] = useState(true);
  const [period, setPeriod] = useState(1);
  const [selection, setSelection] = useState<Selection | null>(null);
  const panel = useRef<HTMLElement>(null);
  const city = findCity(cityId) ?? cities[0];

  const { cityUnits, displayedUnits, cleanups, areas } = useMemo(() => {
    const cityUnits = data.units.filter((item) => item.city === city.id);
    const displayedUnits = unit ? cityUnits.filter((item) => item.id === unit) : cityUnits;
    const displayedIds = new Set(displayedUnits.map((item) => item.id));
    const cutoff = cleanupCutoff(data.today, period);
    return {
      cityUnits, displayedUnits,
      cleanups: data.cleanups.filter(({ cleanup }) =>
        cleanup.city === city.id && displayedIds.has(cleanup.unit) && cleanup.date >= cutoff && cleanup.date <= data.today),
      areas: showZones ? data.zones.filter((zone) => displayedIds.has(zone.unit)) : [],
    };
  }, [city.id, data, period, showZones, unit]);

  const choose = useMemo(() => (next: Selection) => {
    setSelection(next);
    if (!preview && window.matchMedia("(max-width: 860px)").matches) {
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }));
    }
  }, [preview]);

  const points = useMemo<MapPoint[]>(() => [
    ...displayedUnits.flatMap((item) => item.coordinates && insideCity(city, item.coordinates) ? [{
      id: item.id, coordinates: item.coordinates, label: item.title, kind: "unit" as const,
      onClick: () => choose({ kind: "unit", id: item.id }),
    }] : []),
    ...cleanups.map((story) => ({
      id: story.id, coordinates: story.cleanup.coordinates, label: story.title, kind: "cleanup" as const,
      onClick: () => choose({ kind: "cleanup", id: story.id }),
    })),
  ], [choose, city, cleanups, displayedUnits]);

  const selectedUnit = selection?.kind === "unit" ? displayedUnits.find((item) => item.id === selection.id) : undefined;
  const selectedStory = selection?.kind === "cleanup" ? cleanups.find((item) => item.id === selection.id) : undefined;
  const close = () => setSelection(null);
  const map = <ClientOpenStreetMap city={city} points={points} areas={areas} preview={preview} className={preview ? "ea-map-thumbnail" : "ea-city-map-surface"} />;

  if (preview) return <div className="ea-map-preview">{map}
    {selectedUnit && <div className="ea-panel"><Link className="ea-arrow-link" href={`/units/${selectedUnit.id}`}>{selectedUnit.title} ↗</Link></div>}
    {selectedStory && <div className="ea-panel"><Link className="ea-arrow-link" href={`/news/${selectedStory.id}`}>{selectedStory.title} ↗</Link></div>}
  </div>;

  return <>
    <div className="ea-city-choice">
      <label htmlFor="map-city">Выберите город</label>
      <select id="map-city" value={city.id} onChange={(event) => {
        setCityId(event.target.value); setUnit(""); close();
      }}>
        {cities.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
      </select>
    </div>

    <div className="ea-filters ea-city-filters" aria-label="Фильтры карты выбранного города">
      <label>Экоотряд<select value={unit} onChange={(event) => { setUnit(event.target.value); close(); }}>
        <option value="">Все отряды города</option>
        {cityUnits.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      <label>Завершённые уборки<select value={period} onChange={(event) => { setPeriod(Number(event.target.value)); close(); }}>
        {cleanupPeriods.map((item) => <option key={item.months} value={item.months}>{item.title}</option>)}
      </select></label>
      <label className="ea-city-switch"><input type="checkbox" checked={showZones} onChange={(event) => setShowZones(event.target.checked)} />
        Показывать зоны ответственности</label>
    </div>

    <div className="ea-city-layout">
      <div>
        <div className="ea-map-frame">{map}</div>
        <div className="ea-map-legend"><span><b>●</b> Экоотряд</span><span><b>✓</b> Завершённая уборка</span>
          {showZones && <span><b>▰</b> Зона ответственности</span>}</div>
      </div>
      <aside className="ea-city-panel ea-panel" ref={panel} aria-label="Карточка выбранной точки">
        {selectedStory ? <StoryPanel key={selectedStory.id} story={selectedStory} unit={cityUnits.find((item) => item.id === selectedStory.cleanup.unit)} close={close} /> :
          selectedUnit ? <UnitPanel key={selectedUnit.id} unit={selectedUnit} people={data.rosters[selectedUnit.id] ?? []} close={close} /> :
          <>
            <h2>Уборки и отряды</h2>
            <p>Выберите точку на карте или запись из списка.</p>
            <div className="ea-map-records">
              {cleanups.map((story) => <button key={story.id} type="button" onClick={() => choose({ kind: "cleanup", id: story.id })}>
                <span>✓ {story.title}</span><small>{formatDate(story.cleanup.date)}</small>
              </button>)}
              {cleanups.length === 0 && <p>За этот период опубликованных уборок нет.</p>}
              {displayedUnits.map((item) => <button key={item.id} type="button" onClick={() => choose({ kind: "unit", id: item.id })}>
                <span>● {item.title}</span>
              </button>)}
              {displayedUnits.length === 0 && <p>В этом городе пока нет опубликованных отрядов.</p>}
            </div>
          </>}
      </aside>
    </div>
  </>;
}

function StoryPanel({ story, unit, close }: { story: CleanupStory; unit?: CityUnit; close: () => void }) {
  return <article className="ea-map-detail ea-stack">
    <button className="ea-btn ea-btn-line ea-btn-small" type="button" onClick={close}>← К списку</button>
    <p className="ea-meta">{[formatDate(story.cleanup.date), unit?.title].filter(Boolean).join(" · ")}</p>
    <h2>{story.title}</h2><p>{story.cleanup.place}</p>
    <CleanupPhotos cleanup={story.cleanup} />
    <NewsBody text={story.description} rich={story.format === "rich"} />
    <Link className="ea-arrow-link" href={`/news/${story.id}`}>Открыть новость ↗</Link>
  </article>;
}

function UnitPanel({ unit, people, close }: { unit: CityUnit; people: MapData["rosters"][string]; close: () => void }) {
  return <article className="ea-map-detail ea-stack">
    <button className="ea-btn ea-btn-line ea-btn-small" type="button" onClick={close}>← К списку</button>
    <h2>{unit.title}</h2><p className="ea-prose">{unit.description}</p>
    <h3>Состав отряда</h3><UnitRoster people={people} />
    <Link className="ea-arrow-link" href={`/units/${unit.id}`}>Открыть страницу отряда ↗</Link>
  </article>;
}
