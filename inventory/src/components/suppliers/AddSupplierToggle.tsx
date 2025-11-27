"use client";

import { useState, useEffect } from "react";
import { SupplierForm } from "@/components/suppliers/SupplierForm";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";

interface Props {
  isAdmin?: boolean;
}

export const AddSupplierToggle = ({ isAdmin = true }: Props) => {
  const [isVisible, setIsVisible] = useState(false);

  // Prevent body scroll when modal is open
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

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      <Button
        variant="primary"
        onClick={() => setIsVisible(true)}
        className="flex items-center gap-2"
      >
        <Plus className="h-4 w-4" />
        Add New Supplier
      </Button>

      {isVisible && (
        <div
          className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsVisible(false);
            }
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-[0_20px_70px_rgba(15,23,42,0.35)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-white/90 backdrop-blur">
              <p className="text-lg font-semibold text-slate-900">Add New Supplier</p>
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
            <div className="overflow-y-auto max-h-[calc(90vh-80px)] px-6 py-6">
              <SupplierForm onComplete={() => setIsVisible(false)} />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

