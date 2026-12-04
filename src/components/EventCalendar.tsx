import Link from "next/link";
import type { Entry } from "@/lib/eco-model";

const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const monthLabel = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric", timeZone: "UTC" });

export default function EventCalendar({ events }: { events: Entry[] }) {
  const months = [...new Set(events.flatMap((entry) => entry.date ? [entry.date.slice(0, 7)] : []))].slice(0, 4);
  return months.length ? <section className="ea-panel mt-6"><h2>Календарь</h2><div className="ea-calendar-grid">
    {months.map((month) => {
      const first = new Date(month + "-01T00:00:00Z");
      const blanks = (first.getUTCDay() + 6) % 7;
      const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
      return <div key={month}><h3>{monthLabel.format(first)}</h3>
        <div className="ea-calendar-cells">
          {days.map((day) => <span className="ea-calendar-day" key={day}>{day}</span>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`blank-${i}`} />)}
          {Array.from({ length: count }, (_, index) => {
            const day = index + 1;
            const key = month + "-" + String(day).padStart(2, "0");
            const matches = events.filter((entry) => entry.date === key);
            return matches.length ? <a href={"#date-" + key} key={key} className="ea-calendar-active" aria-label={`${key}, событий: ${matches.length}`}>{day}</a> : <span key={key}>{day}</span>;
          })}
        </div>
      </div>;
    })}
    </div>
    {events.map((entry, index) => <div className="ea-admin-row" key={entry.id} id={entry.date !== events[index - 1]?.date ? "date-" + entry.date : undefined}>
      <time dateTime={entry.date}>{entry.date?.split("-").reverse().join(".")}</time><Link className="ea-arrow-link" href={`/events/${entry.id}`}>{entry.title} ↗</Link>
    </div>)}
  </section> : null;
}

