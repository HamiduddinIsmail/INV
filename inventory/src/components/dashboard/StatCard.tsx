import { cn, formatNumber } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: number | string;
  delta?: string;
  variant?: "default" | "success" | "danger";
}

const variantStyles = {
  default: "bg-white",
  success: "bg-emerald-50",
  danger: "bg-rose-50",
};

export const StatCard = ({ label, value, delta, variant = "default" }: StatCardProps) => (
  <div
    className={cn(
      "rounded-xl border border-slate-200 p-4 text-sm text-slate-600",
      variantStyles[variant],
    )}
  >
    <p className="text-xs uppercase text-slate-500">{label}</p>
    <p className="mt-2 text-2xl font-semibold text-slate-900">
      {typeof value === "number" ? formatNumber(value) : value}
    </p>
    {delta && <p className="text-xs text-slate-500">{delta}</p>}
  </div>
);


