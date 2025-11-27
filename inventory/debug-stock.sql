-- Debug query to check stock levels and conversions
-- Run this in Supabase SQL Editor to verify stock is being stored correctly

-- Check stock levels for a specific product
SELECT 
  sl.id,
  p.sku,
  p.name,
  p.unit as base_unit,
  sl.quantity,
  sl.unit as stock_unit,
  l.label as location,
  pb.batch_no
FROM stock_levels sl
JOIN products p ON p.id = sl.product_id
LEFT JOIN locations l ON l.id = sl.location_id
LEFT JOIN product_batches pb ON pb.id = sl.batch_id
ORDER BY p.sku, sl.unit;

-- Check conversions for products
SELECT 
  p.sku,
  p.name,
  p.unit as base_unit,
  puc.from_unit,
  puc.to_unit,
  puc.conversion_rate
FROM product_unit_conversions puc
JOIN products p ON p.id = puc.product_id
ORDER BY p.sku, puc.from_unit;

-- Check stock totals using the view
SELECT 
  product_id,
  sku,
  name,
  base_unit,
  total_stock_base_units
FROM product_stock_totals
ORDER BY sku;

