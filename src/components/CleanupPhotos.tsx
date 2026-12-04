import Image from "next/image";
import type { Cleanup } from "@/lib/eco-model";

export default function CleanupPhotos({ cleanup }: { cleanup: Cleanup }) {
  const photos = [
    { id: cleanup.participantsPhoto, label: "Участники уборки" },
    { id: cleanup.sitePhoto, label: "Место уборки" },
  ];
  return <div className="ea-cleanup-photos">{photos.map(({ id, label }) => id && <figure key={label}>
    <Image src={`/api/files/${id}`} alt={label} width={480} height={320} unoptimized />
    <figcaption>{label}</figcaption>
  </figure>)}</div>;
}
