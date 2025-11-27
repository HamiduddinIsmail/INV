import Link from "next/link";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import {
  QrCode,
  Warehouse,
  Bell,
  Package,
  TrendingUp,
  Shield,
  Zap,
  BarChart3,
  ThermometerSun,
  Droplet,
  Factory,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    title: "QR-first receiving",
    copy: "Capture supplier, SKU, batches, and expiry dates from any device.",
    icon: QrCode,
    color: "green",
  },
  {
    title: "Mini-warehouse clarity",
    copy: "Label every bay and shelf, keep FIFO enforced automatically.",
    icon: Warehouse,
    color: "green-dark",
  },
  {
    title: "Realtime alerts",
    copy: "Track low stock, stock ageing, and expiring batches in one feed.",
    icon: Bell,
    color: "green-light",
  },
];

const stats = [
  { label: "Multi-tenant", value: "Unlimited", icon: Shield },
  { label: "Real-time sync", value: "Instant", icon: Zap },
  { label: "Analytics", value: "Advanced", icon: BarChart3 },
];

const advantageCards = [
  {
    title: "Cold-chain guardians",
    copy: "Track reefer bays, glycol chillers, and last-mile lockers with live probes.",
    metric: "18",
    suffix: "sites online",
    icon: ThermometerSun,
  },
  {
    title: "Water stewardship",
    copy: "Monitor condensate reclaim, CIP cycles, and plant wash-down usage in one pane.",
    metric: "32%",
    suffix: "water saved",
    icon: Droplet,
  },
  {
    title: "Integrated estates",
    copy: "Connect blending, downstream retail, and Setel fulfilment to one stock brain.",
    metric: "11",
    suffix: "business units",
    icon: Factory,
  },
];

const journeySteps = [
  {
    title: "1. Receive & verify",
    detail: "Suppliers pre-alert via QR ASN. Staff scans, grades, and assigns bay instantly.",
  },
  {
    title: "2. Store & govern",
    detail: "Smart shelving enforces FIFO, monitors chillers, and syncs stock levels to SAP.",
  },
  {
    title: "3. Dispatch & assure",
    detail: "Pick waves, proof-of-cold-chain, and transporters all orchestrated in one view.",
  },
];

const partnerLogos = ["Petronas Dagangan", "PETRONAS Chemicals", "KLCC Retail", "Setel", "PRISMA Logistics"];

const capabilityHighlights = [
  { label: "Cold-chain integrity", value: "99.8%", sublabel: "Chilled SKUs within range" },
  { label: "FIFO adherence", value: "94.2%", sublabel: "Automated shelf compliance" },
  { label: "Dispatch SLA", value: "42 min", sublabel: "Average dock turnaround" },
  { label: "Batch traceability", value: "100%", sublabel: "Audit-ready records" },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#ecf8f5]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-emerald-300/40 blur-[160px]" />
        <div className="absolute bottom-0 right-0 h-[380px] w-[380px] rounded-full bg-teal-200/40 blur-[140px]" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-gradient-to-r from-transparent via-emerald-200 to-transparent opacity-60" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 shadow-lg shadow-emerald-500/30">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900">Petronas</p>
              <p className="text-xs font-medium text-emerald-700">Inventory Management System</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-sm font-medium text-slate-700 transition-colors hover:text-slate-900"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all hover:from-emerald-700 hover:to-emerald-800 hover:shadow-xl hover:shadow-emerald-500/40"
            >
              Get started
            </Link>
          </div>
        </header>

        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-6 pb-20 pt-10">
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-2 lg:items-center">
            {/* Left Column - Hero Content */}
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-4 py-1.5 shadow-sm shadow-emerald-100">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Multi-tenant inventory OS
                </span>
              </div>

              <h1 className="text-5xl font-bold leading-tight text-slate-900 lg:text-6xl">
                Petronas-grade accuracy for{" "}
                <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-700 bg-clip-text text-transparent">
                  every batch, bay, and branch.
                </span>
              </h1>

              <p className="text-lg leading-relaxed text-slate-600 lg:text-xl">
                One control tower that stitches refinery output, downstream retail, cold-chain lockers,
                and Setel fulfilment—all with live telemetry, FIFO assurance, and export-ready audits.
              </p>

              <div className="flex flex-wrap gap-4">
                <Link
                  href="/register"
                  className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-emerald-400/50 transition-all hover:scale-[1.02]"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    Launch pilot
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                      LIVE
                    </span>
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 to-teal-500 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
                <Link
                  href="/login"
                  className="rounded-2xl border-2 border-transparent bg-white/80 px-8 py-4 text-base font-semibold text-emerald-800 shadow-lg shadow-emerald-100 transition hover:border-emerald-200 hover:bg-white"
                >
                  View dashboard
                </Link>
              </div>

              <p className="text-sm text-slate-500">
                Reporting exports unlock with CHIP-In powered subscriptions per tenant. Built on Supabase,
                trusted by PETRONAS downstream estates.
              </p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-6 border-t border-emerald-100 pt-8">
                {stats.map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="mb-2 flex justify-center">
                      <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 p-3 shadow-inner shadow-white">
                        <stat.icon className="h-5 w-5 text-emerald-600" />
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column - Immersive panel */}
            <div className="relative">
              <div className="absolute -inset-6 rounded-[40px] bg-gradient-to-r from-emerald-400/40 to-teal-500/30 blur-2xl" />
              <div className="relative rounded-[32px] border border-white/40 bg-[#022c2d]/95 p-8 text-white shadow-[0_30px_120px_rgba(1,33,33,0.5)] backdrop-blur">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm uppercase tracking-[0.3em] text-emerald-200">Command center</p>
                    <p className="text-2xl font-semibold">Petronas Control Tower</p>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-100">
                    LIVE
                  </span>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-4">
                  {capabilityHighlights.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 shadow-inner shadow-black/10"
                    >
                      <p className="text-2xl font-bold text-white">{item.value}</p>
                      <p className="text-xs uppercase tracking-wide text-emerald-100">{item.label}</p>
                      <p className="text-[11px] text-slate-200/80">{item.sublabel}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-8 rounded-3xl bg-white/5 p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-emerald-50">Active workflows</p>
                    <span className="text-xs text-emerald-100">Auto-escalations enabled</span>
                  </div>
                  <div className="mt-4 space-y-4">
                    {features.map((feature) => {
                      const Icon = feature.icon;
                      const palette: Record<string, string> = {
                        green: "from-emerald-400 to-emerald-500",
                        "green-dark": "from-teal-500 to-emerald-600",
                        "green-light": "from-emerald-300 to-teal-400",
                      };

                      return (
                        <div
                          key={feature.title}
                          className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
                        >
                          <div
                            className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${palette[feature.color as keyof typeof palette]} shadow-lg shadow-black/20`}
                          >
                            <Icon className="h-5 w-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-white">{feature.title}</p>
                            <p className="text-xs text-slate-200">{feature.copy}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-8 right-6 hidden w-48 rounded-3xl border border-white/60 bg-white p-4 text-slate-900 shadow-2xl shadow-emerald-200/60 lg:block">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Stability index</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">97.6%</p>
                <p className="text-xs text-slate-500">No excursions detected today.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Advantage Cards */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="rounded-[40px] border border-white/60 bg-white/90 p-8 shadow-[0_30px_80px_rgba(13,148,136,0.08)]">
            <div className="flex flex-col gap-4 pb-10 text-center">
              <span className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-600">
                Sustainability x precision
              </span>
              <h2 className="text-3xl font-bold text-slate-900">Made for Petronas operations & estates</h2>
              <p className="text-sm text-slate-500">
                Overlay ESG telemetry, plant utilities, and product movement without juggling disjointed
                spreadsheets.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {advantageCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="flex h-full flex-col justify-between rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/40 p-6 shadow-lg shadow-emerald-100/80"
                  >
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
                        {card.suffix}
                      </p>
                    </div>
                    <div className="py-6">
                      <p className="text-2xl font-bold text-slate-900">{card.title}</p>
                      <p className="mt-3 text-sm text-slate-600">{card.copy}</p>
                    </div>
                    <p className="text-4xl font-black text-emerald-600">{card.metric}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Journey Section */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <div className="rounded-[40px] bg-gradient-to-br from-[#012b2d] via-[#023733] to-[#045347] p-10 text-white shadow-[0_30px_120px_rgba(2,55,51,0.4)]">
            <div className="flex flex-col gap-3 pb-10">
              <span className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-200">
                Field-to-forecourt journey
              </span>
              <h2 className="text-3xl font-bold">How Petronas teams stay coordinated</h2>
              <p className="text-sm text-emerald-100/80">
                A single workflow ties together refinery batches, depot storage, and retail dispatch with
                full audit trails.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {journeySteps.map((step) => (
                <div key={step.title} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                  <div className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-100">
                    <CheckCircle2 className="h-4 w-4" />
                    {step.title}
                  </div>
                  <p className="text-sm text-emerald-50/90">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Partners */}
        <section className="mx-auto max-w-6xl px-6 pb-20">
          <div className="rounded-[32px] border border-emerald-100 bg-white/90 p-8 shadow-xl shadow-emerald-100/70">
            <p className="text-xs font-semibold uppercase tracking-[0.4em] text-emerald-600">
              Trusted across Petronas ecosystem
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-semibold text-slate-500">
              {partnerLogos.map((partner) => (
                <span
                  key={partner}
                  className="rounded-full border border-emerald-100 bg-white px-4 py-1.5 text-slate-700 shadow-sm"
                >
                  {partner}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="mx-auto max-w-7xl border-t border-emerald-100 px-6 py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded bg-gradient-to-br from-emerald-600 to-emerald-700" />
              <p className="text-sm text-slate-500">
                © {new Date().getFullYear()} Petronas Inventory IMS. Built with Next.js & Supabase.
              </p>
            </div>
            <div className="flex gap-6 text-sm">
              <Link href="/login" className="text-slate-600 transition-colors hover:text-emerald-700">
                Log in
              </Link>
              <Link href="/register" className="text-slate-600 transition-colors hover:text-emerald-700">
                Register
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
