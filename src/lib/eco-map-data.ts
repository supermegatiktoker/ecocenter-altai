import { cityForTerritory, findCity, insideCity, todayInAltai } from "./eco-cities";
import { publicEntries } from "./eco-store";
import { publicRoster } from "./eco-profiles";
import type { Cleanup, Entry } from "./eco-model";

export function readMap() {
  const units = publicEntries("units").flatMap((entry) => {
    const city = cityForTerritory(entry.territory);
    return city ? [{ id: entry.id, title: entry.title, description: entry.description, coordinates: entry.coordinates, city: city.id }] : [];
  });
  const cleanups = publicEntries("news").filter((entry): entry is Entry & { cleanup: Cleanup } => {
    const cleanup = entry.cleanup;
    const city = cleanup && findCity(cleanup.city);
    return !!(cleanup && city && cleanup.participantsPhoto && cleanup.sitePhoto &&
      insideCity(city, cleanup.coordinates) && units.some((unit) => unit.id === cleanup.unit && unit.city === city.id));
  }).map(({ id, title, description, format, cleanup }) => ({ id, title, description, format, cleanup }))
    .sort((a,b) => b.cleanup.date.localeCompare(a.cleanup.date));
  return {
    today: todayInAltai(), units, cleanups,
    zones: publicEntries("zones").flatMap((zone) => zone.unit && zone.polygons ? [{ id: zone.id, label: zone.title, unit: zone.unit, polygons: zone.polygons }] : []),
    rosters: Object.fromEntries(units.map((unit) => [unit.id, publicRoster(unit.id)])),
  };
}
