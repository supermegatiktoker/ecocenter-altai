import ProfileAvatar from "./ProfileAvatar";
import type { publicRoster } from "@/lib/eco-profiles";

export default function UnitRoster({ people }: { people: ReturnType<typeof publicRoster> }) {
  if (!people.length) return <p>Состав отряда пока не указан.</p>;
  return <ul className="ea-roster">{people.map((person) => <li key={person.id} className="ea-person">
    <ProfileAvatar name={person.name} src={person.avatar} />
    <div><strong>{person.name || person.label}</strong>{person.name && <span>{person.label}</span>}
      {person.vk && <a className="ea-arrow-link" href={person.vk} rel="noreferrer">Профиль VK ↗</a>}
    </div>
  </li>)}</ul>;
}
