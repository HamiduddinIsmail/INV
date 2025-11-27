-- Reset Database: Remove all dummy data, keep only admin user
-- Admin email: hamiduddin93@gmail.com
-- This script will:
-- 1. Delete all inventory data (products, batches, stock, movements, etc.)
-- 2. Delete all suppliers and locations
-- 3. Delete all other users and tenants (except admin's tenant)
-- 4. Keep only the admin user and their tenant

DO $$
DECLARE
  v_admin_email text := 'hamiduddin93@gmail.com';
  v_admin_user_id uuid;
  v_admin_tenant_id uuid;
  v_admin_tenant_user_id uuid;
BEGIN
  -- Get admin user ID
  SELECT id INTO v_admin_user_id
  FROM auth.users
  WHERE email = v_admin_email
  LIMIT 1;

  IF v_admin_user_id IS NULL THEN
    RAISE EXCEPTION 'Admin user not found with email: %', v_admin_email;
  END IF;

  -- Get admin's tenant ID
  SELECT tenant_id INTO v_admin_tenant_id
  FROM tenant_users
  WHERE user_id = v_admin_user_id
  LIMIT 1;

  IF v_admin_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Admin user is not linked to any tenant';
  END IF;

  -- Get admin's tenant_user record ID
  SELECT id INTO v_admin_tenant_user_id
  FROM tenant_users
  WHERE user_id = v_admin_user_id
  LIMIT 1;

  RAISE NOTICE 'Found admin user: % (ID: %)', v_admin_email, v_admin_user_id;
  RAISE NOTICE 'Found admin tenant: %', v_admin_tenant_id;
  RAISE NOTICE 'Starting data cleanup...';

  -- Delete in order (respecting foreign key constraints)
  -- Start with child tables that reference other tables

  -- 1. Delete stock movements (references products, batches, locations)
  DELETE FROM stock_movements
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted stock movements';

  -- 2. Delete stock levels (references products, locations, batches)
  DELETE FROM stock_levels
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted stock levels';

  -- 3. Delete alerts (references products)
  DELETE FROM alerts
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted alerts';

  -- 4. Delete product batches (references products, suppliers)
  DELETE FROM product_batches
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted product batches';

  -- 5. Delete unit conversions (references products)
  DELETE FROM product_unit_conversions
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted unit conversions';

  -- 6. Delete products
  DELETE FROM products
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted products';

  -- 7. Delete suppliers
  DELETE FROM suppliers
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted suppliers';

  -- 8. Delete locations
  DELETE FROM locations
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted locations';

  -- 9. Delete subscriptions (if any)
  DELETE FROM subscriptions
  WHERE tenant_id = v_admin_tenant_id;
  RAISE NOTICE 'Deleted subscriptions';

  -- 10. Delete all other tenant_users (except admin)
  DELETE FROM tenant_users
  WHERE tenant_id = v_admin_tenant_id
    AND user_id != v_admin_user_id;
  RAISE NOTICE 'Deleted other tenant users';

  -- 11. Delete all other tenants (except admin's tenant)
  DELETE FROM tenants
  WHERE id != v_admin_tenant_id;
  RAISE NOTICE 'Deleted other tenants';

  -- 12. Delete all other auth users (except admin)
  -- Note: This requires admin privileges. If it fails, you may need to do this manually via Supabase dashboard
  -- For safety, we'll just log a warning
  RAISE NOTICE 'Note: Other auth.users records may still exist. Delete them manually via Supabase dashboard if needed.';

  RAISE NOTICE 'Database reset complete!';
  RAISE NOTICE 'Admin user: % (ID: %)', v_admin_email, v_admin_user_id;
  RAISE NOTICE 'Admin tenant: %', v_admin_tenant_id;
  RAISE NOTICE 'You can now log in as admin and start fresh.';

END $$;

-- Verify the reset
SELECT 
  'Tenants' as table_name,
  COUNT(*) as count
FROM tenants
UNION ALL
SELECT 
  'Tenant Users',
  COUNT(*)
FROM tenant_users
UNION ALL
SELECT 
  'Products',
  COUNT(*)
FROM products
UNION ALL
SELECT 
  'Suppliers',
  COUNT(*)
FROM suppliers
UNION ALL
SELECT 
  'Locations',
  COUNT(*)
FROM locations
UNION ALL
SELECT 
  'Product Batches',
  COUNT(*)
FROM product_batches
UNION ALL
SELECT 
  'Stock Levels',
  COUNT(*)
FROM stock_levels
UNION ALL
SELECT 
  'Stock Movements',
  COUNT(*)
FROM stock_movements
UNION ALL
SELECT 
  'Unit Conversions',
  COUNT(*)
FROM product_unit_conversions
UNION ALL
SELECT 
  'Alerts',
  COUNT(*)
FROM alerts
ORDER BY table_name;

