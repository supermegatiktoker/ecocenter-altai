import Link from "next/link";
import { Intro } from "./EcoPublic";

const messages: Record<string, string> = {
  disabled: "Вход через VK ID пока не настроен.",
  failed: "Не удалось получить подтверждение от VK ID. Попробуйте ещё раз.",
  denied: "Вход через VK ID недоступен для этой учётной записи.",
  connected: "Профиль VK привязан.",
  linked: "Этот VK ID уже связан с другой учётной записью, или у вашего профиля есть привязка.",
  email: "Такой email уже зарегистрирован. Войдите по паролю и привяжите VK в личном кабинете.",
  unit: "Выберите действующий экоотряд перед регистрацией через VK ID.",
};

export function VkNotice({ code }: { code?: string | string[] }) {
  if (typeof code !== "string" || !Object.hasOwn(messages, code)) return null;
  return <p role="status" className={code === "connected" ? "ea-feedback-ok" : "ea-feedback"}>{messages[code]}</p>;
}

export function VkButton({ link = false }: { link?: boolean }) {
  return <Link className="ea-btn ea-btn-line" prefetch={false} href={"/api/auth/vk/start" + (link ? "?link=1" : "")}>
    {link ? "Привязать VK ID" : "Продолжить через VK ID"}
  </Link>;
}

export function AccessPage({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <main className="ea-main"><Intro title={title}>{description}</Intro><div className="ea-container ea-content">
    <section className="ea-panel ea-stack max-w-lg">{children}</section>
  </div></main>;
}
