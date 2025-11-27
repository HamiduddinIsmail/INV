-- Link an existing user to a tenant
-- Replace 'hamiduddin93@gmail.com' with your actual email

DO $$
DECLARE
  v_user_id uuid;
  v_user_email text;
  v_tenant_id uuid;
  v_role_id uuid;
  v_tenant_slug text;
BEGIN
  -- Get user from auth.users
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  WHERE email = 'hamiduddin93@gmail.com'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found with email: hamiduddin93@gmail.com';
  END IF;

  -- Get or create a tenant (using email prefix as slug)
  v_tenant_slug := lower(regexp_replace(v_user_email, '@.*$', ''));
  
  SELECT id INTO v_tenant_id
  FROM tenants
  WHERE slug = v_tenant_slug
  LIMIT 1;

  -- Create tenant if it doesn't exist
  IF v_tenant_id IS NULL THEN
    INSERT INTO tenants (name, slug, status)
    VALUES (
      initcap(v_tenant_slug) || ' Company',
      v_tenant_slug,
      'active'
    )
    RETURNING id INTO v_tenant_id;
  END IF;

  -- Get admin role
  SELECT id INTO v_role_id
  FROM roles
  WHERE name = 'admin'
  LIMIT 1;

  IF v_role_id IS NULL THEN
    RAISE EXCEPTION 'Admin role not found. Run migrations first.';
  END IF;

  -- Link user to tenant (upsert to handle duplicates)
  INSERT INTO tenant_users (tenant_id, user_id, email, role_id, status)
  VALUES (v_tenant_id, v_user_id, v_user_email, v_role_id, 'active')
  ON CONFLICT (tenant_id, email) 
  DO UPDATE SET
    user_id = EXCLUDED.user_id,
    role_id = EXCLUDED.role_id,
    status = 'active';

  RAISE NOTICE 'User % linked to tenant % with admin role', v_user_email, v_tenant_id;
END $$;


