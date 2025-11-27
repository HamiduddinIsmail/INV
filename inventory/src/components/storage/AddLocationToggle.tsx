"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, QrCode, Plus, X, CheckCircle2 } from "lucide-react";

type LocationType = "mini-warehouse" | "shelf" | "chiller";

export const AddLocationToggle = () => {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [formState, setFormState] = useState<{ label: string; type: LocationType }>({
    label: "",
    type: "mini-warehouse",
  });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusVariant, setStatusVariant] = useState<"success" | "error" | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isVisible]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setStatusMessage(null);
    setStatusVariant(null);

    try {
      const response = await fetch("/api/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: formState.label,
          type: formState.type,
        }),
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(body.error || "Unable to create location");
      }

      setStatusVariant("success");
      setStatusMessage(`Location created with code: ${body.code ?? "auto-generated"}`);
      setFormState({ label: "", type: "mini-warehouse" });
      router.refresh();
    } catch (error: any) {
      setStatusVariant("error");
      setStatusMessage(error.message ?? "Unable to create location");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setIsVisible(true)} className="flex items-center gap-2">
        <Plus className="h-4 w-4" />
        Add Location
      </Button>

      {isVisible && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsVisible(false);
            }
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-[0_20px_70px_rgba(15,23,42,0.35)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-white/90 backdrop-blur">
              <p className="text-lg font-semibold text-slate-900">Add New Location</p>
              <Button
                variant="ghost"
                onClick={() => setIsVisible(false)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-all"
                title="Close form"
              >
                <X className="mr-1.5 h-4 w-4" />
                Close
              </Button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              <form className="space-y-5" onSubmit={handleSubmit}>
                <p className="text-sm text-slate-500">
                  Select location type first. The system auto-generates the code (e.g., "Shelf 001").
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2">
                    <span className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                      <QrCode className="h-4 w-4" />
                      Location Type *
                    </span>
                    <select
                      className="h-11 w-full rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-2 text-sm text-slate-900 shadow-inner ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/60 focus-visible:ring-offset-2 transition-all"
                      value={formState.type}
                      onChange={(event) =>
                        setFormState({
                          ...formState,
                          type: event.target.value as LocationType,
                        })
                      }
                      required
                    >
                      <option value="mini-warehouse">🏭 Mini-warehouse</option>
                      <option value="shelf">📦 Shelf</option>
                      <option value="chiller">❄️ Chiller</option>
                    </select>
                  </label>

                  <label className="space-y-2">
                    <span className="text-sm font-medium text-slate-700 flex items-center gap-1.5">
                      <MapPin className="h-4 w-4" />
                      Location Name *
                    </span>
                    <Input
                      value={formState.label}
                      onChange={(event) => setFormState({ ...formState, label: event.target.value })}
                      placeholder="e.g., Front Display Shelf"
                      required
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button type="submit" variant="primary" className="flex-1 sm:flex-none sm:px-6" isLoading={isSubmitting}>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Location
                  </Button>
                  {statusMessage && (
                    <div
                      className={`flex flex-1 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium ${
                        statusVariant === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {statusVariant === "success" ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <span className="text-lg leading-none">⚠️</span>
                      )}
                      <span>{statusMessage}</span>
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
};


