-- Add unit field to product_batches and stock_levels
-- This allows tracking stock in multiple units simultaneously

-- Add unit to product_batches
ALTER TABLE product_batches ADD COLUMN IF NOT EXISTS unit text;
-- Set default to product's base unit for existing records
UPDATE product_batches pb
SET unit = p.unit
FROM products p
WHERE pb.product_id = p.id AND pb.unit IS NULL;

-- Add unit to stock_levels
ALTER TABLE stock_levels ADD COLUMN IF NOT EXISTS unit text;
-- Set default to product's base unit for existing records
UPDATE stock_levels sl
SET unit = p.unit
FROM products p
WHERE sl.product_id = p.id AND sl.unit IS NULL;

-- Update unique constraint on stock_levels to include unit
-- First, drop the old constraint
ALTER TABLE stock_levels DROP CONSTRAINT IF EXISTS stock_levels_tenant_id_product_id_location_id_batch_id_key;

-- Add new constraint that includes unit
ALTER TABLE stock_levels ADD CONSTRAINT stock_levels_unique_per_unit 
  UNIQUE (tenant_id, product_id, location_id, batch_id, unit);

-- Add unit to stock_movements for tracking
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS unit text;

-- Create a view to show total stock in base units
CREATE OR REPLACE VIEW stock_total_base_units AS
SELECT 
  sl.tenant_id,
  sl.product_id,
  p.sku,
  p.name,
  p.unit as base_unit,
  sl.location_id,
  l.code as location_code,
  l.label as location_label,
  -- Group by unit and sum quantities converted to base units
  jsonb_agg(
    jsonb_build_object(
      'unit', COALESCE(sl.unit, p.unit),
      'quantity', sl.quantity,
      'base_quantity', CASE
        WHEN sl.unit = p.unit OR sl.unit IS NULL THEN sl.quantity::numeric
        WHEN EXISTS (
          SELECT 1 FROM product_unit_conversions puc
          WHERE puc.product_id = sl.product_id 
            AND puc.unit = sl.unit
            AND puc.tenant_id = sl.tenant_id
        ) THEN
          sl.quantity::numeric * (
            SELECT base_equivalent 
            FROM product_unit_conversions puc
            WHERE puc.product_id = sl.product_id 
              AND puc.unit = sl.unit
              AND puc.tenant_id = sl.tenant_id
            LIMIT 1
          )
        ELSE sl.quantity::numeric
      END
    ) ORDER BY COALESCE(sl.unit, p.unit)
  ) as stock_by_unit,
  -- Total in base units
  SUM(
    CASE
      WHEN sl.unit = p.unit OR sl.unit IS NULL THEN sl.quantity::numeric
      WHEN EXISTS (
        SELECT 1 FROM product_unit_conversions puc
        WHERE puc.product_id = sl.product_id 
          AND puc.unit = sl.unit
          AND puc.tenant_id = sl.tenant_id
      ) THEN
        sl.quantity::numeric * (
          SELECT base_equivalent 
          FROM product_unit_conversions puc
          WHERE puc.product_id = sl.product_id 
            AND puc.unit = sl.unit
            AND puc.tenant_id = sl.tenant_id
          LIMIT 1
        )
      ELSE sl.quantity::numeric
    END
  ) as total_base_units
FROM stock_levels sl
JOIN products p ON p.id = sl.product_id
LEFT JOIN locations l ON l.id = sl.location_id
WHERE sl.quantity > 0
GROUP BY sl.tenant_id, sl.product_id, p.sku, p.name, p.unit, sl.location_id, l.code, l.label;

-- Create a simpler view for product-level totals
CREATE OR REPLACE VIEW product_stock_totals AS
SELECT 
  tenant_id,
  product_id,
  sku,
  name,
  base_unit,
  SUM(total_base_units) as total_stock_base_units,
  jsonb_agg(
    jsonb_build_object(
      'location_code', location_code,
      'location_label', location_label,
      'stock_by_unit', stock_by_unit,
      'total_base_units', total_base_units
    )
  ) as locations
FROM stock_total_base_units
GROUP BY tenant_id, product_id, sku, name, base_unit;

