import type { Coordinates } from "./eco-model";

export const cities = [
  { id: "barnaul", title: "Барнаул", bounds: [[83.49, 53.225], [83.87, 53.475]] },
  { id: "biysk", title: "Бийск", bounds: [[85.01, 52.425], [85.38, 52.65]] },
  { id: "novoaltaysk", title: "Новоалтайск", bounds: [[83.84, 53.342], [84.07, 53.482]] },
  { id: "rubtsovsk", title: "Рубцовск", bounds: [[81.11, 51.43], [81.39, 51.62]] },
] satisfies { id: string; title: string; bounds: [Coordinates, Coordinates] }[];

export type City = typeof cities[number];
export const cleanupPeriods = [{ months: 1, title: "Последний месяц" }, { months: 6, title: "Последние полгода" }, { months: 12, title: "Последний год" }];
const localDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Barnaul", year: "numeric", month: "2-digit", day: "2-digit" });

export function findCity(id?: string) {
  return cities.find((city) => city.id === id);
}

export function cityForTerritory(territory?: string) {
  const words = territory?.toLocaleLowerCase("ru").split(/[^\p{L}]+/u) ?? [];
  return cities.find((city) => {
    const name = city.title.toLocaleLowerCase("ru");
    return words.includes(name) || words.includes(name + "а");
  });
}

export function insideCity(city: City, [longitude, latitude]: Coordinates) {
  const [[west, south], [east, north]] = city.bounds;
  return longitude >= west && longitude <= east && latitude >= south && latitude <= north;
}

export function todayInAltai() {
  return localDay.format(new Date());
}

export function cleanupCutoff(today: string, months: number) {
  const [year, month, day] = today.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 - months, 1));
  const monthEnd = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, monthEnd));
  return target.toISOString().slice(0, 10);
}
