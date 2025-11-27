-- Update unit conversions to support conversions between any units
-- Drop the old table and create a new one with from_unit and to_unit

-- First, drop dependent views
DROP VIEW IF EXISTS product_stock_totals CASCADE;
DROP VIEW IF EXISTS stock_total_base_units CASCADE;

-- Drop old table (data will be migrated)
CREATE TABLE IF NOT EXISTS product_unit_conversions_new (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  from_unit text not null,
  to_unit text not null,
  conversion_rate numeric(10, 4) not null, -- 1 from_unit = conversion_rate to_unit
  created_at timestamptz not null default now(),
  unique (tenant_id, product_id, from_unit, to_unit),
  check (from_unit != to_unit) -- Prevent self-conversions
);

-- Migrate existing data (convert base_equivalent to from_unit -> base_unit)
INSERT INTO product_unit_conversions_new (tenant_id, product_id, from_unit, to_unit, conversion_rate, created_at)
SELECT 
  tenant_id,
  product_id,
  unit as from_unit,
  (SELECT unit FROM products WHERE id = product_unit_conversions.product_id) as to_unit,
  base_equivalent as conversion_rate,
  created_at
FROM product_unit_conversions;

-- Drop old table (CASCADE to handle any remaining dependencies)
DROP TABLE IF EXISTS product_unit_conversions CASCADE;

-- Rename new table
ALTER TABLE product_unit_conversions_new RENAME TO product_unit_conversions;

-- Recreate RLS policies
ALTER TABLE product_unit_conversions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view unit conversions for their tenant" ON product_unit_conversions;
DROP POLICY IF EXISTS "Users can insert unit conversions for their tenant" ON product_unit_conversions;
DROP POLICY IF EXISTS "Users can update unit conversions for their tenant" ON product_unit_conversions;
DROP POLICY IF EXISTS "Users can delete unit conversions for their tenant" ON product_unit_conversions;

CREATE POLICY "Users can view unit conversions for their tenant"
  ON product_unit_conversions FOR SELECT
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can insert unit conversions for their tenant"
  ON product_unit_conversions FOR INSERT
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can update unit conversions for their tenant"
  ON product_unit_conversions FOR UPDATE
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

CREATE POLICY "Users can delete unit conversions for their tenant"
  ON product_unit_conversions FOR DELETE
  USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_users
      WHERE user_id = auth.uid() AND status = 'active'
    )
  );

-- Update the conversion function to handle multi-step conversions
CREATE OR REPLACE FUNCTION convert_product_unit(
  p_product_id uuid,
  p_from_unit text,
  p_to_unit text,
  p_quantity numeric
) RETURNS numeric
LANGUAGE plpgsql
AS $$
DECLARE
  v_result numeric;
  v_path text[];
  v_current_unit text;
  v_target_unit text;
  v_rate numeric;
BEGIN
  -- If same unit, return as-is
  IF p_from_unit = p_to_unit THEN
    RETURN p_quantity;
  END IF;

  -- Try direct conversion first
  SELECT conversion_rate INTO v_rate
  FROM product_unit_conversions
  WHERE product_id = p_product_id
    AND from_unit = p_from_unit
    AND to_unit = p_to_unit
  LIMIT 1;

  IF v_rate IS NOT NULL THEN
    RETURN p_quantity * v_rate;
  END IF;

  -- Try reverse conversion
  SELECT 1.0 / conversion_rate INTO v_rate
  FROM product_unit_conversions
  WHERE product_id = p_product_id
    AND from_unit = p_to_unit
    AND to_unit = p_from_unit
  LIMIT 1;

  IF v_rate IS NOT NULL THEN
    RETURN p_quantity * v_rate;
  END IF;

  -- Try to find path through base unit
  -- First, convert from_unit to base_unit
  DECLARE
    v_base_unit text;
    v_to_base_rate numeric;
    v_from_base_rate numeric;
  BEGIN
    -- Get base unit
    SELECT unit INTO v_base_unit
    FROM products
    WHERE id = p_product_id;

    -- Convert from_unit to base_unit
    SELECT conversion_rate INTO v_to_base_rate
    FROM product_unit_conversions
    WHERE product_id = p_product_id
      AND from_unit = p_from_unit
      AND to_unit = v_base_unit
    LIMIT 1;

    IF v_to_base_rate IS NULL THEN
      -- Try reverse
      SELECT 1.0 / conversion_rate INTO v_to_base_rate
      FROM product_unit_conversions
      WHERE product_id = p_product_id
        AND from_unit = v_base_unit
        AND to_unit = p_from_unit
      LIMIT 1;
    END IF;

    -- Convert base_unit to to_unit
    SELECT conversion_rate INTO v_from_base_rate
    FROM product_unit_conversions
    WHERE product_id = p_product_id
      AND from_unit = v_base_unit
      AND to_unit = p_to_unit
    LIMIT 1;

    IF v_from_base_rate IS NULL THEN
      -- Try reverse
      SELECT 1.0 / conversion_rate INTO v_from_base_rate
      FROM product_unit_conversions
      WHERE product_id = p_product_id
        AND from_unit = p_to_unit
        AND to_unit = v_base_unit
      LIMIT 1;
    END IF;

    IF v_to_base_rate IS NOT NULL AND v_from_base_rate IS NOT NULL THEN
      RETURN p_quantity * v_to_base_rate * v_from_base_rate;
    END IF;
  END;

  -- If no conversion found, raise error
  RAISE EXCEPTION 'No conversion path found from % to %', p_from_unit, p_to_unit;
END;
$$;

