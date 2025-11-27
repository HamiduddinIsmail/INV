import { cn } from "@/lib/utils";

const variants = {
  default: "bg-white/70 text-slate-700 border-white/60 shadow-sm",
  warning: "bg-amber-50 text-amber-700 border-amber-200 shadow-sm",
  danger: "bg-rose-50 text-rose-700 border-rose-200 shadow-sm",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm",
};

export const Alert = ({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: keyof typeof variants }) => (
  <div
    className={cn(
      "rounded-2xl border px-4 py-3 text-sm leading-6 backdrop-blur",
      variants[variant],
      className,
    )}
    {...props}
  />
);


