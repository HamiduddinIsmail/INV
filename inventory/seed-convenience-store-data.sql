-- Seed Dummy Data for Convenience Store
-- This script creates realistic data for testing the inventory system
-- Run this AFTER reset-database.sql to populate with convenience store data

DO $$
DECLARE
  v_admin_email text := 'hamiduddin93@gmail.com';
  v_admin_user_id uuid;
  v_tenant_id uuid;
  v_admin_role_id uuid;
  
  -- Supplier IDs
  v_supplier_snacks_id uuid;
  v_supplier_beverages_id uuid;
  v_supplier_food_id uuid;
  v_supplier_tobacco_id uuid;
  
  -- Location IDs
  v_location_warehouse_id uuid;
  v_location_shelf_a_id uuid;
  v_location_shelf_b_id uuid;
  v_location_cooler_id uuid;
  
  -- Product IDs (will be set as we create products)
  v_product_chips_id uuid;
  v_product_cookies_id uuid;
  v_product_cola_id uuid;
  v_product_water_id uuid;
  v_product_noodles_id uuid;
  v_product_bread_id uuid;
  v_product_cigarettes_id uuid;
  v_product_candy_id uuid;
  v_product_energy_drink_id uuid;
  v_product_milk_id uuid;
  
  -- Batch IDs
  v_batch_chips_1_id uuid;
  v_batch_cookies_1_id uuid;
  v_batch_cola_1_id uuid;
  v_batch_water_1_id uuid;
  v_batch_noodles_1_id uuid;
  v_batch_bread_1_id uuid;
  v_batch_cigarettes_1_id uuid;
  v_batch_candy_1_id uuid;
  v_batch_energy_1_id uuid;
  v_batch_milk_1_id uuid;
  
BEGIN
  -- Get admin user and tenant
  SELECT id INTO v_admin_user_id
  FROM auth.users
  WHERE email = v_admin_email
  LIMIT 1;

  SELECT tenant_id INTO v_tenant_id
  FROM tenant_users
  WHERE user_id = v_admin_user_id
  LIMIT 1;

  SELECT id INTO v_admin_role_id
  FROM roles
  WHERE name = 'admin'
  LIMIT 1;

  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'Tenant not found for admin user';
  END IF;

  RAISE NOTICE 'Setting up convenience store data for tenant: %', v_tenant_id;

  -- ============================================
  -- 1. CREATE SUPPLIERS
  -- ============================================
  INSERT INTO suppliers (tenant_id, name, contact, status, category)
  VALUES 
    (v_tenant_id, 'Snack Distributor Co.', 
     '{"phone": "+60123456789", "email": "orders@snackdist.com", "address": "123 Food Street, KL", "pic": "Ahmad"}',
     'active', 'Food & Beverages')
  RETURNING id INTO v_supplier_snacks_id;

  INSERT INTO suppliers (tenant_id, name, contact, status, category)
  VALUES 
    (v_tenant_id, 'Beverage Supply Sdn Bhd', 
     '{"phone": "+60198765432", "email": "sales@beveragesupply.com", "address": "456 Drink Avenue, KL", "pic": "Siti"}',
     'active', 'Beverages')
  RETURNING id INTO v_supplier_beverages_id;

  INSERT INTO suppliers (tenant_id, name, contact, status, category)
  VALUES 
    (v_tenant_id, 'Fresh Food Wholesale', 
     '{"phone": "+60123456790", "email": "info@freshfood.com", "address": "789 Fresh Road, KL", "pic": "Lim"}',
     'active', 'Food')
  RETURNING id INTO v_supplier_food_id;

  INSERT INTO suppliers (tenant_id, name, contact, status, category)
  VALUES 
    (v_tenant_id, 'Tobacco Distributor', 
     '{"phone": "+60123456791", "email": "sales@tobacco.com", "address": "321 Tobacco Lane, KL", "pic": "Raj"}',
     'active', 'Tobacco')
  RETURNING id INTO v_supplier_tobacco_id;

  RAISE NOTICE 'Created 4 suppliers';

  -- ============================================
  -- 2. CREATE LOCATIONS
  -- ============================================
  INSERT INTO locations (tenant_id, code, label, type)
  VALUES (v_tenant_id, 'WH-001', 'Main Warehouse', 'mini-warehouse')
  RETURNING id INTO v_location_warehouse_id;

  INSERT INTO locations (tenant_id, code, label, type)
  VALUES (v_tenant_id, 'SHELF-A', 'Shelf A - Snacks', 'shelf')
  RETURNING id INTO v_location_shelf_a_id;

  INSERT INTO locations (tenant_id, code, label, type)
  VALUES (v_tenant_id, 'SHELF-B', 'Shelf B - Food Items', 'shelf')
  RETURNING id INTO v_location_shelf_b_id;

  INSERT INTO locations (tenant_id, code, label, type)
  VALUES (v_tenant_id, 'COOLER-1', 'Cooler Unit 1', 'shelf')
  RETURNING id INTO v_location_cooler_id;

  RAISE NOTICE 'Created 4 locations';

  -- ============================================
  -- 3. CREATE PRODUCTS
  -- ============================================
  -- Snacks
  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'SNACK-001', 'Potato Chips Original 150g', 'Crispy potato chips, original flavor', 'pcs', 20, '1234567890123')
  RETURNING id INTO v_product_chips_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'SNACK-002', 'Chocolate Cookies 200g', 'Premium chocolate chip cookies', 'pcs', 15, '1234567890124')
  RETURNING id INTO v_product_cookies_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'SNACK-003', 'Assorted Candy Mix 100g', 'Mixed fruit flavored candies', 'pcs', 30, '1234567890125')
  RETURNING id INTO v_product_candy_id;

  -- Beverages
  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'BEV-001', 'Cola Soft Drink 500ml', 'Carbonated cola drink', 'pcs', 24, '1234567890126')
  RETURNING id INTO v_product_cola_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'BEV-002', 'Mineral Water 500ml', 'Pure mineral water', 'pcs', 30, '1234567890127')
  RETURNING id INTO v_product_water_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'BEV-003', 'Energy Drink 250ml', 'High energy drink with caffeine', 'pcs', 20, '1234567890128')
  RETURNING id INTO v_product_energy_drink_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'BEV-004', 'Fresh Milk 1L', 'Fresh whole milk', 'pcs', 12, '1234567890129')
  RETURNING id INTO v_product_milk_id;

  -- Food Items
  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'FOOD-001', 'Instant Noodles Curry 85g', 'Spicy curry flavored instant noodles', 'pcs', 50, '1234567890130')
  RETURNING id INTO v_product_noodles_id;

  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'FOOD-002', 'White Bread Loaf 400g', 'Fresh white bread', 'pcs', 10, '1234567890131')
  RETURNING id INTO v_product_bread_id;

  -- Tobacco
  INSERT INTO products (tenant_id, sku, name, description, unit, min_stock, barcode)
  VALUES (v_tenant_id, 'TOB-001', 'Cigarettes Pack 20s', 'Premium cigarette pack', 'pcs', 20, '1234567890132')
  RETURNING id INTO v_product_cigarettes_id;

  RAISE NOTICE 'Created 10 products';

  -- ============================================
  -- 4. CREATE UNIT CONVERSIONS
  -- ============================================
  -- Chips: 1 carton = 24 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_chips_id, 'carton', 'pcs', 24);

  -- Cookies: 1 carton = 12 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_cookies_id, 'carton', 'pcs', 12);

  -- Cola: 1 carton = 24 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_cola_id, 'carton', 'pcs', 24);

  -- Water: 1 carton = 24 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_water_id, 'carton', 'pcs', 24);

  -- Energy Drink: 1 carton = 24 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_energy_drink_id, 'carton', 'pcs', 24);

  -- Milk: 1 carton = 12 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_milk_id, 'carton', 'pcs', 12);

  -- Noodles: 1 carton = 30 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_noodles_id, 'carton', 'pcs', 30);

  -- Bread: 1 pack = 1 pcs (already in pcs, but showing conversion)
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_bread_id, 'pack', 'pcs', 1);

  -- Candy: 1 box = 20 pcs
  INSERT INTO product_unit_conversions (tenant_id, product_id, from_unit, to_unit, conversion_rate)
  VALUES (v_tenant_id, v_product_candy_id, 'box', 'pcs', 20);

  RAISE NOTICE 'Created unit conversions';

  -- ============================================
  -- 5. CREATE PRODUCT BATCHES
  -- ============================================
  -- Chips Batch A00001 - Received in cartons, stored in pcs
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_chips_id, 'A00001', 
          (CURRENT_DATE + INTERVAL '6 months')::date,
          (CURRENT_DATE - INTERVAL '1 month')::date,
          (CURRENT_DATE - INTERVAL '5 days')::timestamptz,
          2, 48, v_supplier_snacks_id, 'carton')
  RETURNING id INTO v_batch_chips_1_id;

  -- Cookies Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_cookies_id, 'A00001',
          (CURRENT_DATE + INTERVAL '8 months')::date,
          (CURRENT_DATE - INTERVAL '2 weeks')::date,
          (CURRENT_DATE - INTERVAL '3 days')::timestamptz,
          3, 36, v_supplier_snacks_id, 'carton')
  RETURNING id INTO v_batch_cookies_1_id;

  -- Cola Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_cola_id, 'A00001',
          (CURRENT_DATE + INTERVAL '12 months')::date,
          (CURRENT_DATE - INTERVAL '1 week')::date,
          (CURRENT_DATE - INTERVAL '2 days')::timestamptz,
          5, 120, v_supplier_beverages_id, 'carton')
  RETURNING id INTO v_batch_cola_1_id;

  -- Water Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_water_id, 'A00001',
          (CURRENT_DATE + INTERVAL '18 months')::date,
          (CURRENT_DATE - INTERVAL '3 days')::date,
          (CURRENT_DATE - INTERVAL '1 day')::timestamptz,
          4, 96, v_supplier_beverages_id, 'carton')
  RETURNING id INTO v_batch_water_1_id;

  -- Noodles Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_noodles_id, 'A00001',
          (CURRENT_DATE + INTERVAL '24 months')::date,
          (CURRENT_DATE - INTERVAL '1 month')::date,
          (CURRENT_DATE - INTERVAL '7 days')::timestamptz,
          2, 60, v_supplier_food_id, 'carton')
  RETURNING id INTO v_batch_noodles_1_id;

  -- Bread Batch A00001 (expires soon - for testing alerts)
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_bread_id, 'A00001',
          (CURRENT_DATE + INTERVAL '2 days')::date,
          CURRENT_DATE::date,
          CURRENT_TIMESTAMP,
          10, 10, v_supplier_food_id, 'pcs')
  RETURNING id INTO v_batch_bread_1_id;

  -- Cigarettes Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_cigarettes_id, 'A00001',
          (CURRENT_DATE + INTERVAL '12 months')::date,
          (CURRENT_DATE - INTERVAL '1 month')::date,
          (CURRENT_DATE - INTERVAL '10 days')::timestamptz,
          10, 10, v_supplier_tobacco_id, 'pcs')
  RETURNING id INTO v_batch_cigarettes_1_id;

  -- Candy Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_candy_id, 'A00001',
          (CURRENT_DATE + INTERVAL '18 months')::date,
          (CURRENT_DATE - INTERVAL '2 weeks')::date,
          (CURRENT_DATE - INTERVAL '4 days')::timestamptz,
          3, 60, v_supplier_snacks_id, 'box')
  RETURNING id INTO v_batch_candy_1_id;

  -- Energy Drink Batch A00001
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_energy_drink_id, 'A00001',
          (CURRENT_DATE + INTERVAL '12 months')::date,
          (CURRENT_DATE - INTERVAL '1 week')::date,
          (CURRENT_DATE - INTERVAL '1 day')::timestamptz,
          3, 72, v_supplier_beverages_id, 'carton')
  RETURNING id INTO v_batch_energy_1_id;

  -- Milk Batch A00001 (expires soon - for testing)
  INSERT INTO product_batches (tenant_id, product_id, batch_no, expiry_date, manufactured_date, received_at, qty_received, qty_available, supplier_id, unit)
  VALUES (v_tenant_id, v_product_milk_id, 'A00001',
          (CURRENT_DATE + INTERVAL '3 days')::date,
          (CURRENT_DATE - INTERVAL '2 days')::date,
          CURRENT_TIMESTAMP,
          2, 24, v_supplier_food_id, 'carton')
  RETURNING id INTO v_batch_milk_1_id;

  RAISE NOTICE 'Created 10 product batches';

  -- ============================================
  -- 6. CREATE STOCK LEVELS
  -- ============================================
  -- Chips: 30 pcs in warehouse, 18 pcs on shelf
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_chips_id, v_location_warehouse_id, v_batch_chips_1_id, 30, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 30;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_chips_id, v_location_shelf_a_id, v_batch_chips_1_id, 18, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 18;

  -- Cookies: 24 pcs in warehouse, 12 pcs on shelf
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_cookies_id, v_location_warehouse_id, v_batch_cookies_1_id, 24, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 24;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_cookies_id, v_location_shelf_a_id, v_batch_cookies_1_id, 12, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 12;

  -- Cola: 72 pcs in warehouse, 48 pcs in cooler
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_cola_id, v_location_warehouse_id, v_batch_cola_1_id, 72, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 72;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_cola_id, v_location_cooler_id, v_batch_cola_1_id, 48, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 48;

  -- Water: 60 pcs in warehouse, 36 pcs in cooler
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_water_id, v_location_warehouse_id, v_batch_water_1_id, 60, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 60;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_water_id, v_location_cooler_id, v_batch_water_1_id, 36, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 36;

  -- Noodles: 40 pcs in warehouse, 20 pcs on shelf
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_noodles_id, v_location_warehouse_id, v_batch_noodles_1_id, 40, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 40;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_noodles_id, v_location_shelf_b_id, v_batch_noodles_1_id, 20, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 20;

  -- Bread: 5 pcs in warehouse, 5 pcs on shelf (low stock)
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_bread_id, v_location_warehouse_id, v_batch_bread_1_id, 5, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 5;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_bread_id, v_location_shelf_b_id, v_batch_bread_1_id, 5, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 5;

  -- Cigarettes: 10 pcs on shelf (all stock on shelf)
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_cigarettes_id, v_location_shelf_a_id, v_batch_cigarettes_1_id, 10, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 10;

  -- Candy: 40 pcs in warehouse, 20 pcs on shelf
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_candy_id, v_location_warehouse_id, v_batch_candy_1_id, 40, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 40;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_candy_id, v_location_shelf_a_id, v_batch_candy_1_id, 20, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 20;

  -- Energy Drink: 48 pcs in warehouse, 24 pcs in cooler
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_energy_drink_id, v_location_warehouse_id, v_batch_energy_1_id, 48, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 48;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_energy_drink_id, v_location_cooler_id, v_batch_energy_1_id, 24, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 24;

  -- Milk: 12 pcs in warehouse, 12 pcs in cooler
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_milk_id, v_location_warehouse_id, v_batch_milk_1_id, 12, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 12;

  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (v_tenant_id, v_product_milk_id, v_location_cooler_id, v_batch_milk_1_id, 12, 'pcs')
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit) DO UPDATE SET quantity = 12;

  RAISE NOTICE 'Created stock levels';

  -- ============================================
  -- 7. CREATE STOCK MOVEMENTS (History)
  -- ============================================
  -- Some inbound movements (receiving)
  INSERT INTO stock_movements (tenant_id, product_id, batch_id, to_location, quantity, direction, actor, unit)
  VALUES (v_tenant_id, v_product_chips_id, v_batch_chips_1_id, v_location_warehouse_id, 48, 'inbound', v_admin_user_id, 'pcs');

  INSERT INTO stock_movements (tenant_id, product_id, batch_id, to_location, quantity, direction, actor, unit)
  VALUES (v_tenant_id, v_product_cola_id, v_batch_cola_1_id, v_location_warehouse_id, 120, 'inbound', v_admin_user_id, 'pcs');

  INSERT INTO stock_movements (tenant_id, product_id, batch_id, from_location, to_location, quantity, direction, actor, unit)
  VALUES (v_tenant_id, v_product_chips_id, v_batch_chips_1_id, v_location_warehouse_id, v_location_shelf_a_id, 18, 'transfer', v_admin_user_id, 'pcs');

  INSERT INTO stock_movements (tenant_id, product_id, batch_id, from_location, to_location, quantity, direction, actor, unit)
  VALUES (v_tenant_id, v_product_cola_id, v_batch_cola_1_id, v_location_warehouse_id, v_location_cooler_id, 48, 'transfer', v_admin_user_id, 'pcs');

  RAISE NOTICE 'Created stock movements';

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Convenience Store Data Seeded Successfully!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Summary:';
  RAISE NOTICE '  - 4 Suppliers';
  RAISE NOTICE '  - 4 Locations (1 Warehouse, 3 Shelves/Coolers)';
  RAISE NOTICE '  - 10 Products (Snacks, Beverages, Food, Tobacco)';
  RAISE NOTICE '  - 9 Unit Conversions';
  RAISE NOTICE '  - 10 Product Batches';
  RAISE NOTICE '  - Stock levels across multiple locations';
  RAISE NOTICE '  - Stock movement history';
  RAISE NOTICE '';
  RAISE NOTICE 'Test scenarios:';
  RAISE NOTICE '  - Bread: Low stock (10 pcs, min: 10) - should trigger alert';
  RAISE NOTICE '  - Bread & Milk: Expiring soon (within 3 days) - should trigger alert';
  RAISE NOTICE '  - Products with unit conversions (carton/box to pcs)';
  RAISE NOTICE '  - Stock across multiple locations (warehouse + shelves)';
  RAISE NOTICE '========================================';

END $$;

-- Verify the data
SELECT 
  'Suppliers' as category,
  COUNT(*) as count
FROM suppliers
UNION ALL
SELECT 
  'Locations',
  COUNT(*)
FROM locations
UNION ALL
SELECT 
  'Products',
  COUNT(*)
FROM products
UNION ALL
SELECT 
  'Unit Conversions',
  COUNT(*)
FROM product_unit_conversions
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
ORDER BY category;

