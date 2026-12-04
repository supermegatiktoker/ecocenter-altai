import Link from "next/link";
import { formatDate, labels, type Collection, type Entry } from "@/lib/eco-model";
import Reveal from "./Reveal";

export function Intro({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="ea-intro"><div className="ea-container"><Link className="ea-back" href="/">← На главную</Link><h1>{title}</h1>{children && <div className="ea-lead">{children}</div>}</div></div>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="ea-empty">{children}</div>;
}

export function EntryCards({ items, kind }: { items: Entry[]; kind: Collection }) {
  return <div className="ea-cards">{items.map((entry, index) => <Reveal as="article" className="ea-card" delay={(index % 3) * 55} key={entry.id}>
    {entry.image && <div className="ea-card-media"><div className="ea-card-photo" style={{ backgroundImage: "url(/api/files/" + entry.image + ")" }} /></div>}
    <div className="ea-card-content"><p className="ea-meta">{[entry.date && formatDate(entry.date), entry.territory, entry.category].filter(Boolean).join(" · ") || labels[kind]}</p>
      <h3><Link href={`/${kind}/${entry.id}`}>{entry.title}<span aria-hidden="true">↗</span></Link></h3>
      <p className="ea-excerpt">{entry.format === "rich"
        ? entry.description.replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/g, "$1").replace(/^\s*(?:## |\- )/gm, "").replace(/\*\*([^*]+)\*\*|_([^_]+)_/g, "$1$2")
        : entry.description}</p>
      {entry.state && <p className="ea-tag">{entry.state}</p>}
    </div>
  </Reveal>)}</div>;
}

