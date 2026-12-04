"use client";

import { useCallback, useState } from "react";
import { cities, cityForTerritory, findCity, insideCity } from "@/lib/eco-cities";
import type { Cleanup, Coordinates } from "@/lib/eco-model";
import ClientOpenStreetMap from "./ClientOpenStreetMap";

export type CleanupUnitOption = { id: string; title: string; territory?: string };

export default function CleanupFields({ entry, units }: { entry?: Cleanup; units: CleanupUnitOption[] }) {
  const [enabled, setEnabled] = useState(!!entry);
  const [cityId, setCityId] = useState(entry?.city ?? cities[0].id);
  const [unit, setUnit] = useState(entry?.unit ?? "");
  const [longitude, setLongitude] = useState(entry ? String(entry.coordinates[0]) : "");
  const [latitude, setLatitude] = useState(entry ? String(entry.coordinates[1]) : "");
  const [showMap, setShowMap] = useState(false);
  const city = findCity(cityId) ?? cities[0];
  const options = units.filter((item) => cityForTerritory(item.territory)?.id === city.id);
  const point: Coordinates = [Number(longitude), Number(latitude)];
  const selected = longitude && latitude && insideCity(city, point) ? point : null;
  const choosePoint = useCallback(([x, y]: Coordinates) => {
    setLongitude(String(Number(x.toFixed(7))));
    setLatitude(String(Number(y.toFixed(7))));
  }, []);

  return <fieldset className="ea-panel ea-cleanup-fields">
    <legend>Уборка на карте</legend>
    <label className="ea-checkbox"><input type="checkbox" name="cleanupEnabled" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
      Эта новость о завершённой уборке</label>
    {enabled && <div className="ea-stack">
      <div className="ea-form-grid">
        <label>Город<select name="cleanupCity" value={city.id} onChange={(event) => {
          setCityId(event.target.value); setUnit(""); setLongitude(""); setLatitude("");
        }}>{cities.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label>Экоотряд<select name="cleanupUnit" required value={unit} onChange={(event) => setUnit(event.target.value)}>
          <option value="">{options.length ? "Выберите отряд" : "Нет опубликованных отрядов"}</option>
          {options.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label>
        <label>Дата уборки<input name="cleanupDate" type="date" defaultValue={entry?.date} required /></label>
      </div>
      <label>Место уборки<input name="cleanupPlace" defaultValue={entry?.place} required maxLength={240} placeholder="Например, берег возле городского парка" /></label>
      <button type="button" className="ea-btn ea-btn-line" aria-expanded={showMap} onClick={() => setShowMap(!showMap)}>{showMap ? "Свернуть карту" : "Выбрать точку на карте"}</button>
      {showMap && <div className="ea-map-frame ea-unit-map"><ClientOpenStreetMap city={city} selectable onSelect={choosePoint} selectedCoordinates={selected} className="h-[320px]" /></div>}
      <div className="ea-form-grid">
        <label>Долгота<input name="cleanupLongitude" type="number" step="any" value={longitude} required onChange={(event) => setLongitude(event.target.value)} /></label>
        <label>Широта<input name="cleanupLatitude" type="number" step="any" value={latitude} required onChange={(event) => setLatitude(event.target.value)} /></label>
      </div>
      {longitude && latitude && !selected && <p className="ea-feedback">Точка находится за пределами выбранного города.</p>}
      <p>Для публикации нужны оба фото. JPEG, PNG или WebP, до 1,5 МБ каждое.</p>
      <div className="ea-form-grid">
        <label>{entry?.participantsPhoto ? "Заменить фото участников" : "Фото участников"}<input name="participantsPhoto" type="file" accept="image/png,image/jpeg,image/webp" /></label>
        <label>{entry?.sitePhoto ? "Заменить фото места уборки" : "Фото места уборки"}<input name="sitePhoto" type="file" accept="image/png,image/jpeg,image/webp" /></label>
      </div>
    </div>}
  </fieldset>;
}
