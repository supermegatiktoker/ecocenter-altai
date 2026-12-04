import { database } from "./eco-store";

export const siteCopyId = "eco-site-copy";
export const siteFields = [
  ["homeLead", "Описание на главной", "Объединяем экологические отряды Алтайского края. Координируем действия, развиваем экологическое просвещение и вместе заботимся о природе региона."],
  ["network", "Как устроена сеть", "Отряды самостоятельно выбирают, как работать на своей территории. ЭкоЦентр помогает им договариваться о совместных действиях, обмениваться опытом и показывать результаты жителям края."],
  ["mission", "Миссия проекта", "Помогать жителям и волонтёрским командам заботиться о природе Алтайского края и видеть результаты этой работы."],
  ["email", "Публичный email", ""],
  ["community", "Ссылка на сообщество", ""],
] as const;

export function siteCopy() {
  const row = database().prepare("SELECT live FROM records WHERE id=? AND kind='site-copy'").get(siteCopyId);
  const stored = typeof row?.live === "string" ? JSON.parse(row.live) as Record<string, string> : {};
  return {
    homeLead: stored.homeLead ?? siteFields[0][2], network: stored.network ?? siteFields[1][2], mission: stored.mission ?? siteFields[2][2],
    email: stored.email ?? process.env.ECO_PUBLIC_EMAIL ?? "", community: stored.community ?? process.env.ECO_PUBLIC_COMMUNITY_URL ?? "",
  };
}
