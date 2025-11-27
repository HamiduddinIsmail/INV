import { cn } from "@/lib/utils";

const variantClasses = {
  primary:
    "bg-gradient-to-tr from-emerald-500 via-teal-500 to-blue-500 text-white shadow-[0_15px_35px_rgba(16,185,129,0.35)] hover:translate-y-[-1px] focus-visible:outline-teal-500",
  secondary:
    "bg-white/85 text-slate-900 border border-slate-200/80 shadow-inner hover:bg-white focus-visible:outline-slate-300",
  outline:
    "border border-slate-300/80 text-slate-700 bg-white/80 hover:bg-white focus-visible:outline-slate-300",
  ghost: "text-slate-200 hover:bg-white/10 focus-visible:outline-white/30",
} as const;

const baseClasses =
  "inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium tracking-tight transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export type ButtonVariant = keyof typeof variantClasses;

export const buttonVariants = (variant: ButtonVariant = "primary") =>
  cn(baseClasses, variantClasses[variant]);


