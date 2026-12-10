import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ComponentProps } from "react";

const base =
  "group/btn inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-300 ease-emphasized hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.97] active:duration-100 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:hover:translate-y-0";

const variantClasses = {
  primary: "btn-shine bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "btn-shine bg-surface-inverse text-inverse-foreground hover:opacity-90",
  outline: "border border-border-strong bg-transparent text-foreground hover:bg-surface-2",
  ghost: "text-foreground hover:bg-surface-2",
} as const;

export type ButtonVariant = keyof typeof variantClasses;

export function buttonClasses(variant: ButtonVariant = "primary", className = "") {
  return `${base} ${variantClasses[variant]} ${className}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: ButtonVariant };

export function ButtonLink({ variant = "primary", className = "", ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}

type ExternalLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: ButtonVariant };

export function ButtonAnchor({ variant = "primary", className = "", ...props }: ExternalLinkProps) {
  return <a className={buttonClasses(variant, className)} {...props} />;
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 transition-transform duration-200 ease-emphasized group-hover/btn:translate-x-0.5 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}
