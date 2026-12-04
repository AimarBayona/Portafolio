import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLElement> & { children: ReactNode; interactive?: boolean };

export function Card({ children, className = "", interactive = false, ...props }: CardProps) {
  return (
    <article
      className={`rounded-lg border border-border bg-surface p-5 sm:p-6 ${
        interactive ? "transition-[border-color,box-shadow,transform] duration-200 ease-emphasized hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </article>
  );
}

export function CardTitle({ children, className = "", as: Tag = "h3" }: { children: ReactNode; className?: string; as?: "h2" | "h3" | "h4" }) {
  return <Tag className={`text-lg font-semibold leading-snug text-foreground ${className}`}>{children}</Tag>;
}

export function CardDescription({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`mt-2 text-sm leading-relaxed text-muted-foreground ${className}`}>{children}</p>;
}
