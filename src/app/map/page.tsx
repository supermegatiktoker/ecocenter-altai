import { connection } from "next/server";
import { Intro } from "@/components/EcoPublic";
import CityCleanupMap from "@/components/CityCleanupMap";
import { readMap } from "@/lib/eco-map-data";

export default async function MapPage({ searchParams }: PageProps<"/map">) {
  await connection();
  const { city, unit } = await searchParams;
  const initialCity = typeof city === "string" ? city : undefined;
  const initialUnit = typeof unit === "string" ? unit : undefined;
  return <main className="ea-main"><Intro title="Карта экоотрядов и уборок">Выберите город, чтобы увидеть его отряды, зоны ответственности и места завершённых уборок.</Intro>
    <section className="ea-content ea-container">
      <CityCleanupMap key={`${initialCity ?? ""}:${initialUnit ?? ""}`} data={readMap()} initialCity={initialCity} initialUnit={initialUnit} />
    </section>
  </main>;
}
