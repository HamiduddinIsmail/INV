"use client";

import useSWR from "swr";

export interface TenantSummary {
  tenantId: string;
  role: string;
}

const fetcher = (url: string) =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error("Failed to fetch tenant context");
    return res.json();
  });

export const useTenant = () => {
  const { data, error, isLoading } = useSWR<TenantSummary>(
    "/api/auth/context",
    fetcher,
  );

  return {
    tenant: data,
    isLoading,
    isError: !!error,
  };
};


