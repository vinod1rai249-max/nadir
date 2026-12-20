import { Ban, CircleCheck, TriangleAlert } from "lucide-react";
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { useT } from "../i18n/i18n";
import type { Rating } from "../types";

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold min-h-11 ";
  const v = {
    primary: "bg-blue-800 text-white hover:bg-blue-900",
    secondary: "bg-white text-slate-900 border border-slate-400 hover:bg-slate-100",
    danger: "bg-red-700 text-white hover:bg-red-800",
  }[variant];
  return <button {...p} className={base + v + " " + className} />;
}

export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLElement>) {
  return <section {...rest} className={"rounded-xl bg-white border border-slate-300 p-4 " + className}>{children}</section>;
}

const RATING_STYLE: Record<Rating, { cls: string; Icon: typeof CircleCheck }> = {
  go: { cls: "bg-green-100 text-green-900 border-green-700", Icon: CircleCheck },
  care: { cls: "bg-amber-100 text-amber-950 border-amber-700", Icon: TriangleAlert },
  avoid: { cls: "bg-red-100 text-red-950 border-red-700", Icon: Ban },
};

export function RatingBadge({ rating, className = "" }: { rating: Rating; className?: string }) {
  const t = useT();
  const { cls, Icon } = RATING_STYLE[rating];
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-sm font-semibold ${cls} ${className}`}>
      <Icon aria-hidden size={16} />
      {t(`rating.${rating}`)}
    </span>
  );
}

export function Spinner({ label }: { label: string }) {
  return <p role="status" className="p-6 text-center text-slate-700">{label}</p>;
}
