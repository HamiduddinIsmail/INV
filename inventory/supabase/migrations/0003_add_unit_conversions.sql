-- Add unit conversion table for products
create table if not exists product_unit_conversions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  unit text not null,
  base_equivalent numeric(10, 4) not null, -- How many base units = 1 of this unit
  created_at timestamptz not null default now(),
  unique (tenant_id, product_id, unit)
);

-- Add RLS policies
alter table product_unit_conversions enable row level security;

create policy "Users can view unit conversions for their tenant"
  on product_unit_conversions for select
  using (
    tenant_id in (
      select tenant_id from tenant_users
      where user_id = auth.uid() and status = 'active'
    )
  );

create policy "Users can insert unit conversions for their tenant"
  on product_unit_conversions for insert
  with check (
    tenant_id in (
      select tenant_id from tenant_users
      where user_id = auth.uid() and status = 'active'
    )
  );

create policy "Users can update unit conversions for their tenant"
  on product_unit_conversions for update
  using (
    tenant_id in (
      select tenant_id from tenant_users
      where user_id = auth.uid() and status = 'active'
    )
  );

create policy "Users can delete unit conversions for their tenant"
  on product_unit_conversions for delete
  using (
    tenant_id in (
      select tenant_id from tenant_users
      where user_id = auth.uid() and status = 'active'
    )
  );

-- Helper function to convert between units
create or replace function convert_product_unit(
  p_product_id uuid,
  p_from_unit text,
  p_to_unit text,
  p_quantity numeric
) returns numeric
language plpgsql
as $$
declare
  v_base_unit text;
  v_from_equivalent numeric;
  v_to_equivalent numeric;
  v_base_quantity numeric;
  v_converted_quantity numeric;
begin
  -- Get the product's base unit
  select unit into v_base_unit
  from products
  where id = p_product_id;

  -- If converting to/from base unit, use direct conversion
  if p_from_unit = v_base_unit then
    -- Converting from base unit
    select base_equivalent into v_to_equivalent
    from product_unit_conversions
    where product_id = p_product_id and unit = p_to_unit;
    
    if v_to_equivalent is null then
      raise exception 'No conversion found for unit %', p_to_unit;
    end if;
    
    return p_quantity / v_to_equivalent;
  elsif p_to_unit = v_base_unit then
    -- Converting to base unit
    select base_equivalent into v_from_equivalent
    from product_unit_conversions
    where product_id = p_product_id and unit = p_from_unit;
    
    if v_from_equivalent is null then
      raise exception 'No conversion found for unit %', p_from_unit;
    end if;
    
    return p_quantity * v_from_equivalent;
  else
    -- Converting between two non-base units
    -- First convert to base, then to target unit
    select base_equivalent into v_from_equivalent
    from product_unit_conversions
    where product_id = p_product_id and unit = p_from_unit;
    
    select base_equivalent into v_to_equivalent
    from product_unit_conversions
    where product_id = p_product_id and unit = p_to_unit;
    
    if v_from_equivalent is null or v_to_equivalent is null then
      raise exception 'No conversion found for units % or %', p_from_unit, p_to_unit;
    end if;
    
    -- Convert to base units first
    v_base_quantity := p_quantity * v_from_equivalent;
    -- Then convert to target unit
    v_converted_quantity := v_base_quantity / v_to_equivalent;
    
    return v_converted_quantity;
  end if;
end;
$$;

