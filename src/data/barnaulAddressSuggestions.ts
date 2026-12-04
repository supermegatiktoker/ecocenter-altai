export type BarnaulAddressSuggestion = { address: string; coordinates: [number, number]; keywords: string[] };

export const barnaulAddressSuggestions: BarnaulAddressSuggestion[] = [
  { address: "улица Воровского, 113, Барнаул", coordinates: [83.792147, 53.366376], keywords: ["воровского", "113", "врз"] },
  { address: "проспект Ленина, 61, Барнаул", coordinates: [83.7692, 53.3468], keywords: ["ленина", "61"] },
  { address: "парк «Изумрудный», Барнаул", coordinates: [83.7456, 53.3419], keywords: ["изумрудный", "парк"] },
  { address: "площадь Октября, Барнаул", coordinates: [83.7661, 53.3594], keywords: ["октября", "площадь"] },
  { address: "Речной вокзал, Барнаул", coordinates: [83.8014, 53.3255], keywords: ["речной", "вокзал", "обь"] },
  { address: "Нагорный парк, Барнаул", coordinates: [83.8052, 53.3304], keywords: ["нагорный", "парк"] },
  { address: "проспект Ленина, 154, Барнаул", coordinates: [83.7558, 53.3741], keywords: ["ленина", "154"] },
  { address: "проспект Строителей, 16, Барнаул", coordinates: [83.7566, 53.3492], keywords: ["строителей", "16"] },
  { address: "улица Молодёжная, 56, Барнаул", coordinates: [83.7764, 53.3451], keywords: ["молодежная", "молодёжная", "56"] },
  { address: "улица Малахова, 86, Барнаул", coordinates: [83.7165, 53.3444], keywords: ["малахова", "86"] },
  { address: "улица Балтийская, 53, Барнаул", coordinates: [83.6578, 53.3216], keywords: ["балтийская", "53"] },
  { address: "улица Попова, 70, Барнаул", coordinates: [83.6958, 53.3432], keywords: ["попова", "70"] },
  { address: "Павловский тракт, 251В, Барнаул", coordinates: [83.6848, 53.3355], keywords: ["павловский", "тракт", "251"] },
  { address: "улица Антона Петрова, 219Б, Барнаул", coordinates: [83.7056, 53.3601], keywords: ["антона", "петрова", "219"] },
  { address: "улица Северо-Западная, 28, Барнаул", coordinates: [83.7315, 53.3604], keywords: ["северо", "западная", "28"] },
  { address: "улица Чкалова, 57, Барнаул", coordinates: [83.7804, 53.3331], keywords: ["чкалова", "57"] },
  { address: "улица Никитина, 111, Барнаул", coordinates: [83.7906, 53.3336], keywords: ["никитина", "111"] },
  { address: "улица Гоголя, 47, Барнаул", coordinates: [83.7956, 53.3316], keywords: ["гоголя", "47"] },
  { address: "Демидовская площадь, Барнаул", coordinates: [83.7894, 53.3338], keywords: ["демидовская", "площадь"] },
  { address: "Барнаульский зоопарк «Лесная сказка», Барнаул", coordinates: [83.7067, 53.3364], keywords: ["зоопарк", "лесная", "сказка"] },
];

const normalize = (value: string) => value.toLowerCase().replace(/ё/g, "е").replace(/[^а-я0-9]/g, "");

export function searchBarnaulAddressSuggestions(query: string) {
  const words = query
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\b(ул|улица)\.?\s*/g, "")
    .replace(/\b(пр|проспект)\.?\s*/g, "")
    .split(/\s+/)
    .map(normalize)
    .filter((word) => word.length > 1 && word !== "барнаул");
  return barnaulAddressSuggestions.filter((item) => words.every((word) => normalize(item.address).includes(word) || item.keywords.some((keyword) => normalize(keyword).includes(word)))).slice(0, 5);
}
