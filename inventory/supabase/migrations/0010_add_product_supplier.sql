-- Add supplier_id to products table for primary supplier mapping
-- This allows products to have a default/primary supplier while still
-- allowing different suppliers per batch in product_batches

alter table products
  add column if not exists supplier_id uuid references suppliers(id);

create index if not exists products_supplier_id_idx
  on products (tenant_id, supplier_id);

-- Optional: Add a comment explaining the relationship
comment on column products.supplier_id is 'Primary/default supplier for this product. Individual batches may use different suppliers via product_batches.supplier_id';

