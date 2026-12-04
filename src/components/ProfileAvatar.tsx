import Image from "next/image";

export default function ProfileAvatar({ name, src }: { name: string; src: string | null }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("");
  return src ? <Image className="ea-avatar" src={src} width={44} height={44} alt="" unoptimized />
    : <span aria-hidden="true" className="ea-avatar">{initials || "·"}</span>;
}
