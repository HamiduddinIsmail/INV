import { NextResponse } from "next/server";
import { getTenantContext } from "@/lib/auth";

export const GET = async () => {
  try {
    const ctx = await getTenantContext();
    if (!ctx) {
      return NextResponse.json({ tenantId: null }, { status: 200 });
    }
    return NextResponse.json(ctx);
  } catch {
    return NextResponse.json(
      { error: "Unable to load tenant context" },
      { status: 500 },
    );
  }
};

