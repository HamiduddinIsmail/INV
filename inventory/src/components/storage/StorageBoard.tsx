"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Warehouse, Package, Snowflake, Copy, CheckCircle2, MapPin } from "lucide-react";

interface Location {
  id: string;
  label: string;
  code?: string;
  type?: string;
}

interface Props {
  locations: Location[];
}

export const StorageBoard = ({ locations }: Props) => {
  const [copiedLocationId, setCopiedLocationId] = useState<string | null>(null);

  const getLocationIcon = (type?: string) => {
    switch (type) {
      case "shelf":
        return Package;
      case "chiller":
        return Snowflake;
      default:
        return Warehouse;
    }
  };

  const getLocationColor = (type?: string) => {
    switch (type) {
      case "shelf":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "chiller":
        return "bg-cyan-50 text-cyan-700 border-cyan-200";
      default:
        return "bg-slate-50 text-slate-700 border-slate-200";
    }
  };

  const handleCopyQR = (locationId: string) => {
    const prefix = process.env.NEXT_PUBLIC_QR_PREFIX ?? "ims";
    navigator.clipboard
      .writeText(`${prefix}:${locationId}`)
      .then(() => {
        setCopiedLocationId(locationId);
        setTimeout(() => setCopiedLocationId(null), 2000);
      })
      .catch(() => {
        alert("Unable to copy QR payload");
      });
  };

  return (
    <div className="space-y-6">
      {/* Locations List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-slate-600" />
                Warehouse Locations
              </CardTitle>
              <p className="mt-1.5 text-sm text-slate-500">
                Generate QR codes per bay and link them to SKU positions.
              </p>
            </div>
            <Badge variant="default" className="text-xs">
              {locations.length} {locations.length === 1 ? "location" : "locations"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {locations.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {locations.map((location) => {
                const Icon = getLocationIcon(location.type);
                const isCopied = copiedLocationId === location.id;
                return (
                  <div
                    key={location.id}
                    className={`group relative overflow-hidden rounded-2xl border-2 bg-gradient-to-br from-white to-slate-50/50 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-slate-300 ${
                      isCopied ? "border-emerald-300 bg-emerald-50/50" : "border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl border-2 ${getLocationColor(
                              location.type,
                            )}`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-slate-900 truncate">
                              {location.label}
                            </h3>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">
                              {location.code}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="default"
                          className={`mt-2 text-xs capitalize ${getLocationColor(location.type)}`}
                        >
                          {location.type?.replace("-", " ") || "Unknown"}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopyQR(location.id)}
                      className={`mt-3 w-full justify-center gap-2 transition-all ${
                        isCopied
                          ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                          : "hover:bg-slate-100"
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copy QR Payload
                        </>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <Alert variant="default" className="border-dashed">
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Warehouse className="h-12 w-12 text-slate-300 mb-3" />
                <p className="font-medium text-slate-700 mb-1">No locations yet</p>
                <p className="text-sm text-slate-500">
                  Create your first location to begin labeling the warehouse.
                </p>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

    </div>
  );
};
