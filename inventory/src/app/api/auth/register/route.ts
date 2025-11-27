import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { slugify } from "@/lib/slug";

const schema = z.object({
  companyName: z.string().min(2),
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  country: z.string().optional(),
});

export const POST = async (request: Request) => {
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { companyName, fullName, email, password, country } = parsed.data;

  try {
    let slug = slugify(companyName);
    let suffix = 1;

    while (true) {
      const { data: existing } = await supabase
        .from("tenants")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();

      if (!existing) break;
      slug = `${slugify(companyName)}-${suffix}`;
      suffix += 1;
    }

    const { data: tenant, error: tenantError } = await supabase
      .from("tenants")
      .insert({
        name: companyName,
        slug,
        country,
      })
      .select("*")
      .single();

    if (tenantError || !tenant) {
      throw tenantError;
    }

    const { data: role } = await supabase
      .from("roles")
      .select("id")
      .eq("name", "admin")
      .maybeSingle();

    if (!role?.id) {
      throw new Error("Admin role missing");
    }

    const { data: user, error: userError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          fullName,
        },
      });

    if (userError || !user.user) {
      throw userError;
    }

    const { error: tenantUserError } = await supabase.from("tenant_users").insert({
      tenant_id: tenant.id,
      user_id: user.user.id,
      email,
      role_id: role.id,
      status: "active",
    });

    if (tenantUserError) {
      throw tenantUserError;
    }

    return NextResponse.json({ tenantId: tenant.id, userId: user.user.id });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to register tenant at this time." },
      { status: 500 },
    );
  }
};


