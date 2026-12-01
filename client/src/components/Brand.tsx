import { Link } from "wouter";

export function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className="brand-mark-wrap">
      <img
        className={small ? "brand-mark brand-mark-small" : "brand-mark"}
        src="/get-mchongo-mark.png"
        alt="Get Mchongo logo"
        width={43}
        height={43}
        decoding="async"
      />
      <span className="brand-santa-hat" aria-hidden="true" />
    </span>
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
