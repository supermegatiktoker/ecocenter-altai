import Link from "next/link";
import { AccountForm } from "./EcoAdminForms";
import { Empty } from "./EcoPublic";
import { roleNames, type Role } from "@/lib/eco-model";
import { database } from "@/lib/eco-store";

type Row = {
  id: string; email: string; role: Role; unit: string | null; requestedUnit: string | null;
  disabled: number; givenName: string; familyName: string;
};

const pageSize = 25;
const name = (row: Row) => [row.givenName, row.familyName].filter(Boolean).join(" ");
const searchable = (text: string) => text.normalize("NFC").toLocaleLowerCase("ru").replaceAll("ё", "е");

export default function AccountDirectory({ units, search, adminId }: {
  units: { id: string; title: string }[];
  search: Record<string, string | string[] | undefined>;
  adminId: string;
}) {
  const query = typeof search.q === "string" ? search.q.trim().slice(0,254) : "";
  const unitFilter = typeof search.unit === "string" && units.some(({ id }) => id === search.unit) ? search.unit : "";
  const terms = searchable(query).split(/\s+/).filter(Boolean);
  const rows = database().prepare(`SELECT id,email,role,unit,requested_unit AS requestedUnit,disabled,
    given_name AS givenName,family_name AS familyName FROM users
    WHERE (?='' OR unit=? OR requested_unit=?)`).all(unitFilter,unitFilter,unitFilter) as Row[];
  const matches = rows.filter((row) => {
    const haystack = searchable([name(row), row.email, row.id].join(" "));
    return terms.every((term) => haystack.includes(term));
  }).sort((a,b) => name(a).localeCompare(name(b),"ru") || a.email.localeCompare(b.email));
  const last = Math.max(1,Math.ceil(matches.length/pageSize));
  const requestedPage = typeof search.page === "string" ? Number(search.page) : 1;
  const page = Number.isSafeInteger(requestedPage) ? Math.min(last, Math.max(1, requestedPage)) : 1;
  const pageLink = (target: number) => "/admin?" + new URLSearchParams({ section:"accounts",q:query,unit:unitFilter,page:String(target) });
  const titles = new Map(units.map((unit) => [unit.id,unit.title]));

  return <div className="ea-two"><section className="ea-panel ea-stack">
    <h2>Зарегистрированные пользователи</h2>
    <form action="/admin" className="ea-form">
      <input type="hidden" name="section" value="accounts" />
      <div className="ea-form-grid">
        <label>Имя, фамилия или email<input name="q" defaultValue={query} maxLength={254} placeholder="Например, Анна Иванова" /></label>
        <label>Экоотряд<select name="unit" defaultValue={unitFilter}><option value="">Все отряды</option>
          {units.map((unit) => <option value={unit.id} key={unit.id}>{unit.title}</option>)}</select></label>
      </div>
      <div className="ea-actions"><button className="ea-btn ea-btn-line">Найти</button>
        {(query || unitFilter) && <Link className="ea-arrow-link" href="/admin?section=accounts">Сбросить фильтры</Link>}</div>
    </form>
    {matches.length > 0 && <p className="ea-meta">Найдено пользователей: {matches.length}</p>}
    {matches.slice((page-1)*pageSize,page*pageSize).map((account) => {
      const current = account.unit && titles.get(account.unit);
      const requested = account.requestedUnit && titles.get(account.requestedUnit);
      const email = account.email.endsWith(".invalid") ? "" : account.email;
      return <details className="ea-membership" key={account.id}>
        <summary>{name(account) || email || "Профиль VK"} · {roleNames[account.role]}
          {current ? " · " + current : requested ? " · выбран «" + requested + "»" : ""}</summary>
        {current && requested && current !== requested && <p>При регистрации выбран «{requested}».</p>}
        {account.id === adminId ? <p>Это ваша учётная запись. Её может изменить другой сисадмин.</p> :
          <AccountForm key={JSON.stringify(account)} units={units} existing={{ ...account,email,disabled:!!account.disabled }} />}
      </details>;
    })}
    {!matches.length && <Empty>Пользователи не найдены.</Empty>}
    {last > 1 && <nav aria-label="Страницы списка пользователей" className="ea-actions">
      {page > 1 && <Link href={pageLink(page-1)} className="ea-btn ea-btn-line">← Назад</Link>}
      <span>{page} из {last}</span>
      {page < last && <Link href={pageLink(page+1)} className="ea-btn ea-btn-line">Далее →</Link>}
    </nav>}
  </section><section className="ea-panel"><h2>Новая служебная учётная запись</h2><AccountForm units={units} /></section></div>;
}
