-- Fix adjust_stock_level function to preserve unit field when moving stock
-- This ensures the unit is maintained when stock is moved between locations

CREATE OR REPLACE FUNCTION adjust_stock_level (
  p_tenant_id uuid,
  p_product_id uuid,
  p_batch_id uuid,
  p_from_location uuid,
  p_to_location uuid,
  p_quantity int,
  p_actor uuid
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unit text;
BEGIN
  -- Get the unit from the source stock level
  SELECT unit INTO v_unit
  FROM stock_levels
  WHERE tenant_id = p_tenant_id
    AND product_id = p_product_id
    AND location_id = p_from_location
    AND (batch_id = p_batch_id OR (batch_id IS NULL AND p_batch_id IS NULL))
  LIMIT 1;

  -- If no unit found, get it from the product's base unit
  IF v_unit IS NULL THEN
    SELECT unit INTO v_unit
    FROM products
    WHERE id = p_product_id;
  END IF;

  -- Update source location (decrease quantity)
  UPDATE stock_levels
    SET quantity = quantity - p_quantity,
        updated_at = now()
  WHERE tenant_id = p_tenant_id
    AND product_id = p_product_id
    AND location_id = p_from_location
    AND (batch_id = p_batch_id OR (batch_id IS NULL AND p_batch_id IS NULL))
    AND (unit = v_unit OR (unit IS NULL AND v_unit IS NULL));

  -- Insert or update destination location (increase quantity)
  INSERT INTO stock_levels (tenant_id, product_id, location_id, batch_id, quantity, unit)
  VALUES (p_tenant_id, p_product_id, p_to_location, p_batch_id, p_quantity, v_unit)
  ON CONFLICT (tenant_id, product_id, location_id, batch_id, unit)
  DO UPDATE SET 
    quantity = stock_levels.quantity + excluded.quantity,
    updated_at = now();

  -- Record the movement
  INSERT INTO stock_movements (
    tenant_id,
    product_id,
    batch_id,
    from_location,
    to_location,
    quantity,
    direction,
    actor,
    unit,
    metadata
  )
  VALUES (
    p_tenant_id,
    p_product_id,
    p_batch_id,
    p_from_location,
    p_to_location,
    p_quantity,
    'transfer',
    p_actor,
    v_unit,
    jsonb_build_object('method', 'fifo')
  );
END;
$$;

