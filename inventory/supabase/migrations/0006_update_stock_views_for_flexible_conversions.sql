-- Update stock calculation views to use the new flexible conversion structure
-- Note: Views were dropped in migration 0005, so we recreate them here

-- Helper function to convert any unit to base unit
CREATE OR REPLACE FUNCTION convert_to_base_unit(
  p_product_id uuid,
  p_unit text,
  p_quantity numeric,
  p_tenant_id uuid
) RETURNS numeric
LANGUAGE plpgsql
AS $$
DECLARE
  v_base_unit text;
  v_result numeric;
BEGIN
  -- Get base unit
  SELECT unit INTO v_base_unit
  FROM products
  WHERE id = p_product_id;

  -- If already base unit, return as-is
  IF p_unit = v_base_unit OR p_unit IS NULL THEN
    RETURN p_quantity;
  END IF;

  -- Try direct conversion to base unit
  SELECT conversion_rate INTO v_result
  FROM product_unit_conversions
  WHERE product_id = p_product_id
    AND from_unit = p_unit
    AND to_unit = v_base_unit
    AND tenant_id = p_tenant_id
  LIMIT 1;

  IF v_result IS NOT NULL THEN
    RETURN p_quantity * v_result;
  END IF;

  -- Try reverse conversion (from base to unit, then invert)
  SELECT 1.0 / conversion_rate INTO v_result
  FROM product_unit_conversions
  WHERE product_id = p_product_id
    AND from_unit = v_base_unit
    AND to_unit = p_unit
    AND tenant_id = p_tenant_id
  LIMIT 1;

  IF v_result IS NOT NULL THEN
    RETURN p_quantity * v_result;
  END IF;

  -- Try using the convert_product_unit function
  BEGIN
    SELECT convert_product_unit(p_product_id, p_unit, v_base_unit, p_quantity) INTO v_result;
    RETURN v_result;
  EXCEPTION WHEN OTHERS THEN
    -- If conversion fails, return original quantity (assume it's already in base units)
    RETURN p_quantity;
  END;
END;
$$;

-- Update the stock_total_base_units view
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
      'base_quantity', convert_to_base_unit(sl.product_id, sl.unit, sl.quantity::numeric, sl.tenant_id)
    ) ORDER BY COALESCE(sl.unit, p.unit)
  ) as stock_by_unit,
  -- Total in base units
  SUM(convert_to_base_unit(sl.product_id, sl.unit, sl.quantity::numeric, sl.tenant_id)) as total_base_units
FROM stock_levels sl
JOIN products p ON p.id = sl.product_id
LEFT JOIN locations l ON l.id = sl.location_id
WHERE sl.quantity > 0
GROUP BY sl.tenant_id, sl.product_id, p.sku, p.name, p.unit, sl.location_id, l.code, l.label;

