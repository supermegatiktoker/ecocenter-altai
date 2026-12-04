import Image from "next/image";
import Link from "next/link";

type BrandLogoProps = { className?: string };

/** Compact, shared project mark. It never mutates the page during navigation. */
export default function BrandLogo({ className = "" }: BrandLogoProps) {
  return <Link href="/" aria-label="Второе дыхание — на главную" className={`brand-logo ${className}`}>
    <Image src="/images/vtoroe-dyhanie-mark.png" alt="Второе дыхание" width={84} height={84} priority className="brand-logo__image" />
  </Link>;
}
