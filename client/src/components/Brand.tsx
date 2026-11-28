import { Link } from "wouter";

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <img
      className={small ? "brand-mark brand-mark-small" : "brand-mark"}
      src="/get-mchongo-mark.png"
      alt="Get Mchongo logo"
      width={43}
      height={43}
      decoding="async"
    />
  );
}

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand${light ? " brand-light" : ""}`} aria-label="Get Mchongo home">
      <BrandMark />
      <span className="brand-wordmark">Get <strong>Mchongo</strong></span>
    </Link>
  );
}
