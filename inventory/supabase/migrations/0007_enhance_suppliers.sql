-- Enhance suppliers table with lifecycle fields and metadata
alter table suppliers
  add column if not exists status text not null default 'active',
  add column if not exists category text,
  add column if not exists compliance_expiry date,
  add column if not exists notes text,
  add column if not exists tags text[] default '{}'::text[];

create index if not exists suppliers_tenant_status_idx
  on suppliers (tenant_id, status);

