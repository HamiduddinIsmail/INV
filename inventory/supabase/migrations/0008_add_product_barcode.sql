-- Add barcode field to products table
alter table products
  add column if not exists barcode text;

-- Create index for barcode lookups (useful for scanning workflows)
create index if not exists products_tenant_barcode_idx
  on products (tenant_id, barcode)
  where barcode is not null;

-- Add unique constraint per tenant (barcode should be unique per tenant)
create unique index if not exists products_tenant_barcode_unique_idx
  on products (tenant_id, barcode)
  where barcode is not null;

