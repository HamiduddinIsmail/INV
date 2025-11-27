import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const verifySignature = (payload: string, signature: string | null) => {
  const secret = process.env.CHIPIN_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const digest = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  if (digest.length !== signature.length) return false;
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
};

export const POST = async (request: Request) => {
  const rawBody = await request.text();
  const signature = request.headers.get("x-chipin-signature");

  if (!verifySignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  const supabase = createSupabaseServiceClient();

  try {
    if (event.type === "subscription.updated") {
      const status = event.data.status;
      await supabase
        .from("subscriptions")
        .update({
          status,
          renews_at: event.data.renews_at,
        })
        .eq("chipin_reference", event.data.id);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
};


