export const directions = [
  "Экологический мониторинг", "Экологическое просвещение", "Экологические акции",
  "Восстановление территорий", "Экологическое добровольчество",
] as const;

export const collections = ["units", "zones", "events", "results", "materials", "news", "municipalities", "monitoring", "applications"] as const;
export type Collection = typeof collections[number];
export type Coordinates = [longitude: number, latitude: number];
export type Cleanup = {
  city: string;
  unit: string;
  date: string;
  coordinates: Coordinates;
  place: string;
  participantsPhoto?: string;
  sitePhoto?: string;
};
export type Shape = Coordinates[][][];
export const roles = ["admin", "smm", "leader", "participant"] as const;
export type Role = typeof roles[number];
export const roleNames: Record<Role, string> = { admin: "Сисадмин", smm: "SMM", leader: "Руководитель экоотряда", participant: "Участник экоотряда" };
export const isStaff = (role: Role) => role === "admin" || role === "smm";

export type RecordData = {
  title: string;
  description: string;
  format?: "rich";
  cleanup?: Cleanup;
  territory?: string;
  unit?: string;
  event?: string;
  category?: string;
  date?: string;
  endTime?: string;
  time?: string;
  state?: string;
  address?: string;
  organization?: string;
  year?: string;
  contact?: string;
  image?: string;
  document?: string;
  quantity?: number;
  measure?: string;
  coordinates?: Coordinates;
  polygons?: Shape;
};

export type Entry = RecordData & { id: string; updated: string };
export const labels: Record<Collection, string> = {
  units: "Экоотряды", zones: "Зоны ответственности", events: "Мероприятия",
  results: "Результаты", materials: "Методические материалы", news: "Новости",
  municipalities: "Муниципальные границы", monitoring: "Объекты мониторинга", applications: "Заявки и сотрудничество",
};

export const eventStates = ["Запланировано", "Проводится", "Завершено", "Отменено"];
export const unitStates = ["Активен", "Архивный"];
export const materialCategories = ["Методические рекомендации", "Организация мероприятий", "Экологический мониторинг", "Экологическое просвещение", "Волонтёрство", "Образовательные материалы"];

export function formatDate(date?: string) {
  return date ? new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date)) : "";
}

export function asCollection(value: string): Collection | undefined {
  return collections.find((kind) => kind === value);
}

