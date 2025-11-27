import * as React from "react";
import { cn } from "@/lib/utils";

export const Table = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableElement>) => (
  <table
    className={cn(
      "w-full overflow-hidden rounded-2xl border border-white/60 bg-white/90 text-left text-sm text-slate-600 shadow-sm",
      className,
    )}
    {...props}
  />
);

export const THead = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500" {...props} />
);

export const TBody = (props: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className="divide-y divide-slate-100" {...props} />
);

export const TR = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={cn("transition hover:bg-slate-50/80", className)} {...props} />
);

export const TH = ({
  className,
  ...props
}: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th className={cn("px-4 py-3 font-medium text-slate-600", className)} {...props} />
);

export const TD = ({
  className,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={cn("px-4 py-3 text-slate-600", className)} {...props} />
);


