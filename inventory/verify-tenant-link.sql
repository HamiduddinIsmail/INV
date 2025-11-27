-- Verify your tenant_users record exists and is active
-- Run this to check if the record is properly set up

SELECT 
  tu.id,
  tu.tenant_id,
  tu.user_id,
  tu.email,
  tu.status,
  tu.role_id,
  t.name as tenant_name,
  t.slug as tenant_slug,
  r.name as role_name,
  au.id as auth_user_id,
  au.email as auth_email,
  CASE 
    WHEN tu.user_id = au.id THEN '✓ Match'
    ELSE '✗ Mismatch'
  END as user_id_match
FROM tenant_users tu
JOIN tenants t ON t.id = tu.tenant_id
JOIN roles r ON r.id = tu.role_id
LEFT JOIN auth.users au ON au.email = tu.email
WHERE tu.email = 'hamiduddin93@gmail.com'
  AND tu.status = 'active';

-- Also check if there are any inactive records
SELECT 
  'Inactive records' as note,
  COUNT(*) as count
FROM tenant_users
WHERE email = 'hamiduddin93@gmail.com'
  AND status != 'active';

