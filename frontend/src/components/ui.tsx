import { Ban, CircleAlert, CircleCheck } from "lucide-react";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { useT } from "../i18n/i18n";
import type { Rating } from "../types";

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-2 font-body font-bold min-h-12 transition ";
  const v = {
    primary: "bg-teal text-white hover:bg-teal/90",
    secondary: "bg-white text-text border border-line hover:border-teal hover:bg-panel",
    danger: "bg-avoid text-white hover:bg-red-800",
  }[variant];
  return <button {...p} className={base + v + " " + className} />;
}

export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={"rounded-3xl border border-line bg-white p-5 sm:p-6 " + className}>{children}</section>;
}

/** The deep-teal hero card. White on #004349 is about 11:1; the amber accent is about 6:1. */
export function HeroCard({ children, className = "", ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={"rounded-[2rem] bg-teal p-6 text-white sm:p-8 " + className}>{children}</section>;
}

export function StatTile({ label, value, sub, className = "" }: { label: string; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={"rounded-3xl border border-line bg-white p-4 " + className}>
      <p className="text-sm font-semibold text-mute">{label}</p>
      <p className="num mt-1 text-5xl">{value}</p>
      {sub && <p className="mt-1 text-sm text-ink">{sub}</p>}
    </div>
  );
}

export const RATING_STYLE: Record<Rating, { chip: string; bar: string; text: string; Icon: typeof CircleCheck }> = {
  go: { chip: "bg-go-bg text-go-ink border-go", bar: "bg-go", text: "text-go", Icon: CircleCheck },
  care: { chip: "bg-care-bg text-care-ink border-care", bar: "bg-care", text: "text-care", Icon: CircleAlert },
  avoid: { chip: "bg-avoid-bg text-avoid-ink border-avoid", bar: "bg-avoid", text: "text-avoid", Icon: Ban },
};

export function RatingBadge({ rating, className = "" }: { rating: Rating; className?: string }) {
  const t = useT();
  const { chip, Icon } = RATING_STYLE[rating];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-sm font-bold ${chip} ${className}`}>
      <Icon aria-hidden size={16} />
      {t(`rating.${rating}`)}
    </span>
  );
}

export function Spinner({ label }: { label: string }) {
  return <p role="status" className="p-6 text-center text-mute">{label}</p>;
}
