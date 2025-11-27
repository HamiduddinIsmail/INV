-- Direct fix: Link user to tenant
-- First, run the debug script to get your actual user_id, then use it here

-- Step 1: Get your user_id from auth.users (replace email if needed)
-- SELECT id, email FROM auth.users WHERE email = 'hamiduddin93@gmail.com';

-- Step 2: Get or create tenant
WITH user_info AS (
  SELECT id as user_id, email 
  FROM auth.users 
  WHERE email = 'hamiduddin93@gmail.com'
  LIMIT 1
),
tenant_info AS (
  SELECT COALESCE(
    (SELECT id FROM tenants WHERE slug = lower(regexp_replace((SELECT email FROM user_info), '@.*$', '')) LIMIT 1),
    (SELECT id FROM tenants ORDER BY created_at DESC LIMIT 1),
    (INSERT INTO tenants (name, slug, status) 
     VALUES (
       COALESCE((SELECT initcap(regexp_replace(email, '@.*$', '')) || ' Company' FROM user_info), 'My Company'),
       COALESCE((SELECT lower(regexp_replace(email, '@.*$', '')) FROM user_info), 'my-company'),
       'active'
     ) RETURNING id)
  ) as tenant_id
),
role_info AS (
  SELECT id as role_id FROM roles WHERE name = 'admin' LIMIT 1
)
INSERT INTO tenant_users (tenant_id, user_id, email, role_id, status)
SELECT 
  (SELECT tenant_id FROM tenant_info),
  (SELECT user_id FROM user_info),
  (SELECT email FROM user_info),
  (SELECT role_id FROM role_info),
  'active'
ON CONFLICT (tenant_id, email) 
DO UPDATE SET
  user_id = EXCLUDED.user_id,
  role_id = EXCLUDED.role_id,
  status = 'active';

-- Step 3: Verify it worked
SELECT 
  tu.*,
  t.name as tenant_name,
  r.name as role_name,
  au.email as auth_email
FROM tenant_users tu
JOIN tenants t ON t.id = tu.tenant_id
JOIN roles r ON r.id = tu.role_id
JOIN auth.users au ON au.id = tu.user_id
WHERE tu.email = 'hamiduddin93@gmail.com';

