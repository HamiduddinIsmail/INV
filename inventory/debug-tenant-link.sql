-- Debug script: Check if user is properly linked to tenant
-- This will show you what's in the database vs what the app is looking for

-- 1. Check all users in auth.users
SELECT 
  id as user_id,
  email,
  email_confirmed_at,
  created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- 2. Check tenant_users records
SELECT 
  tu.id,
  tu.tenant_id,
  tu.user_id,
  tu.email,
  tu.status,
  t.name as tenant_name,
  r.name as role_name
FROM tenant_users tu
LEFT JOIN tenants t ON t.id = tu.tenant_id
LEFT JOIN roles r ON r.id = tu.role_id
ORDER BY tu.created_at DESC;

-- 3. Check if there's a mismatch between auth.users and tenant_users
SELECT 
  au.id as auth_user_id,
  au.email as auth_email,
  tu.user_id as tenant_user_id,
  tu.email as tenant_email,
  tu.status,
  tu.tenant_id,
  t.name as tenant_name
FROM auth.users au
LEFT JOIN tenant_users tu ON tu.user_id = au.id
LEFT JOIN tenants t ON t.id = tu.tenant_id
WHERE au.email = 'hamiduddin93@gmail.com';

