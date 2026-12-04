export type EcoReport = {
  id: string;
  date: string;
  createdAt: string;
  title: string;
  category: string;
  area: string;
  address?: string;
  status: "Новое" | "На проверке" | "Опубликовано" | "Отклонено";
  description: string;
  author?: string;
  email?: string;
  files: string[];
  photos: string[];
  color: string;
  x: number;
  y: number;
  coordinates?: [number, number];
  userSubmitted?: boolean;
};

export const REPORTS_KEY = "vtoroe-dyhanie-reports-v1";

export const testReports: EcoReport[] = [
  { id: "ВД-2026-4812", date: "18 окт 2026", createdAt: "2026-10-18", title: "Дым над частным сектором", category: "Загрязнение воздуха", area: "Поток", status: "Новое", description: "В утренние часы над частным сектором виден плотный дым, ощущается резкий химический запах.", author: "Анна К.", email: "anna@example.ru", files: ["дым_утро.jpg", "дым_улица.jpg"], photos: [], color: "bg-[#d6b589]", x: 32, y: 44, coordinates: [83.721, 53.314] },
  { id: "ВД-2026-4809", date: "16 окт 2026", createdAt: "2026-10-16", title: "Стихийная свалка у лесополосы", category: "Свалка", area: "Индустриальный район", status: "На проверке", description: "Строительный мусор, пакеты и крупногабаритные отходы лежат у въезда в лесополосу.", files: ["свалка.jpg"], photos: [], color: "bg-[#a6be82]", x: 61, y: 32, coordinates: [83.661, 53.351] },
  { id: "ВД-2026-4795", date: "10 окт 2026", createdAt: "2026-10-10", title: "Мусор у берега Оби", category: "Загрязнение водоёмов", area: "Затон", status: "Опубликовано", description: "На береговой линии после выходных осталось много пластиковых бутылок и упаковки.", author: "Илья Н.", files: ["берег.jpg", "пластик.jpg"], photos: [], color: "bg-[#83b5bd]", x: 79, y: 56, coordinates: [83.690, 53.312] },
  { id: "ВД-2026-4788", date: "7 окт 2026", createdAt: "2026-10-07", title: "Вырубка молодых деревьев", category: "Незаконная вырубка", area: "Центральный район", status: "Отклонено", description: "Сообщение о вырубке деревьев возле жилого квартала. Данные требуют уточнения.", files: ["деревья.jpg"], photos: [], color: "bg-[#789e62]", x: 50, y: 66 },
  { id: "ВД-2026-4781", date: "4 окт 2026", createdAt: "2026-10-04", title: "Загрязнение общественной территории", category: "Отходы", area: "Ленинский район", status: "Новое", description: "Переполненные контейнеры и мусор на прилегающей территории несколько дней.", author: "Сергей В.", files: ["контейнеры.jpg"], photos: [], color: "bg-[#d19c69]", x: 24, y: 72 },
];

export function readReports(): EcoReport[] {
  if (typeof window === "undefined") return testReports;
  try {
    const saved = window.localStorage.getItem(REPORTS_KEY);
    if (saved) {
      const reports = JSON.parse(saved) as EcoReport[];
      return reports.map((report) => report.coordinates ? report : { ...report, coordinates: testReports.find((item) => item.id === report.id)?.coordinates });
    }
  } catch { /* restore the test data below */ }
  const seeded = structuredClone(testReports);
  window.localStorage.setItem(REPORTS_KEY, JSON.stringify(seeded));
  return seeded;
}

export function writeReports(reports: EcoReport[]) {
  window.localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

export function resetReports() {
  window.localStorage.removeItem(REPORTS_KEY);
}
