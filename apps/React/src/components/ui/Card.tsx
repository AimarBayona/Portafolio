import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <article className={`rounded-lg border border-border bg-surface p-5 sm:p-6 ${className}`}>{children}</article>;
}
