import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*\n]+\*\*|_[^_\n]+_|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if (link) return <a key={index} href={link[2]} rel="noopener noreferrer">{link[1]}</a>;
    return part;
  });
}

export default function NewsBody({ text, rich = false }: { text: string; rich?: boolean }) {
  if (!rich) return <p className="ea-prose">{text}</p>;
  return <div className="ea-news-body">{text.trim().split(/\n\s*\n/).flatMap((block, index) => {
    const lines = block.split("\n");
    const result: ReactNode[] = [];
    let list: ReactNode[] = [];
    function closeList() {
      if (!list.length) return;
      result.push(<ul key={result.length}>{list}</ul>);
      list = [];
    }
    for (const [lineIndex, line] of lines.entries()) {
      if (line.startsWith("- ")) {
        list.push(<li key={lineIndex}>{inline(line.slice(2))}</li>);
        continue;
      }
      closeList();
      if (line.startsWith("## ")) result.push(<h2 key={result.length}>{inline(line.slice(3))}</h2>);
      else if (line.trim()) result.push(<p key={result.length}>{inline(line)}</p>);
    }
    closeList();
    return <div key={index}>{result}</div>;
  })}</div>;
}
