import Link from "next/link";
import { connection } from "next/server";
import { Intro } from "@/components/EcoPublic";
import { ApplicationForm } from "@/components/EcoForms";
import { siteCopy } from "@/lib/eco-site";

export default async function ContactsPage() {
  await connection();
  const { email, community } = siteCopy();
  return <main className="ea-main"><Intro title="Контакты и участие">Присоединяйтесь к сети или предложите совместное мероприятие.</Intro>
    <div className="ea-container ea-content ea-two"><section className="ea-panel"><h2>Заявка координатору</h2><ApplicationForm /></section>
      <aside className="ea-stack"><section className="ea-panel"><h2>Как подключиться</h2><ol className="list-decimal pl-5"><li>Расскажите, где работает ваша команда.</li><li>Опишите направления её деятельности.</li><li>Дождитесь ответа координатора по указанной почте.</li></ol><p>Карточка отряда появляется в реестре после проверки и согласования данных.</p></section>
        <section className="ea-panel"><h2>Связь с проектом</h2>
          {email && <p><a className="ea-arrow-link" href={"mailto:" + email}>{email}</a></p>}
          {community?.startsWith("https://") && <p><a className="ea-arrow-link" href={community}>Официальное сообщество ↗</a></p>}
          <Link className="ea-arrow-link" href="/map/report">Сообщить о проблеме в Барнауле ↗</Link>
        </section></aside>
    </div></main>;
}

