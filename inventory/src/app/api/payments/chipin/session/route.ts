import { NextResponse } from "next/server";
import axios from "axios";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  planId: z.string().optional(),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const payload = await request.json().catch(() => ({}));
  const parsed = schema.parse(payload);

  const planId =
    parsed.planId ?? process.env.NEXT_PUBLIC_CHIPIN_STANDARD_PLAN ?? "standard";
  const apiBase = process.env.CHIPIN_API_BASE;
  const apiKey = process.env.CHIPIN_API_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!apiBase || !apiKey || !appUrl) {
    return NextResponse.json({ error: "Chip-In not configured" }, { status: 500 });
  }

  try {
    const response = await axios.post(
      `${apiBase}/v1/checkout/sessions`,
      {
        plan_id: planId,
        tenant_reference: ctx.tenantId,
        success_url: `${appUrl}/billing/success`,
        cancel_url: `${appUrl}/billing/cancelled`,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      },
    );

    await supabase.from("subscriptions").upsert({
      tenant_id: ctx.tenantId,
      plan_id: planId,
      status: "pending",
      chipin_reference: response.data.id,
    });

    return NextResponse.json({ checkoutUrl: response.data.checkout_url });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to start checkout" },
      { status: 500 },
    );
  }
};


