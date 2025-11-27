create extension if not exists "pgcrypto";

create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  status text not null default 'active',
  country text,
  created_at timestamptz not null default now()
);

create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text
);

insert into roles (name, description)
  values
    ('staff', 'Can receive, move, and dispatch inventory'),
    ('manager', 'Can manage products, suppliers, alerts'),
    ('admin', 'Full tenant control')
on conflict (name) do nothing;

create table if not exists tenant_users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid references auth.users(id),
  role_id uuid not null references roles(id),
  email text not null,
  invited_by uuid,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  unique (tenant_id, email)
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  contact jsonb,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  sku text not null,
  name text not null,
  description text,
  unit text default 'pcs',
  min_stock int default 0,
  unique (tenant_id, sku)
);

create table if not exists product_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  batch_no text not null,
  expiry_date date,
  manufactured_date date,
  received_at timestamptz not null default now(),
  qty_received int not null,
  qty_available int not null,
  supplier_id uuid references suppliers(id),
  unique (tenant_id, product_id, batch_no)
);

create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  label text not null,
  type text not null default 'mini-warehouse',
  unique (tenant_id, code)
);

create table if not exists stock_levels (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  batch_id uuid references product_batches(id),
  quantity int not null default 0,
  updated_at timestamptz not null default now(),
  unique (tenant_id, product_id, location_id, batch_id)
);

create table if not exists stock_movements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid not null references products(id),
  batch_id uuid references product_batches(id),
  from_location uuid references locations(id),
  to_location uuid references locations(id),
  quantity int not null,
  direction text not null,
  actor uuid not null,
  metadata jsonb,
  occurred_at timestamptz not null default now()
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  product_id uuid references products(id),
  alert_type text not null,
  payload jsonb,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  chipin_reference text not null,
  plan_id text not null,
  status text not null default 'inactive',
  renews_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace view stock_on_hand as
select
  sl.tenant_id,
  p.sku,
  sum(sl.quantity) as quantity
from stock_levels sl
join products p on p.id = sl.product_id
group by sl.tenant_id, p.sku;

create or replace function adjust_stock_level (
  p_tenant_id uuid,
  p_product_id uuid,
  p_batch_id uuid,
  p_from_location uuid,
  p_to_location uuid,
  p_quantity int,
  p_actor uuid
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update stock_levels
    set quantity = quantity - p_quantity,
        updated_at = now()
  where tenant_id = p_tenant_id
    and product_id = p_product_id
    and location_id = p_from_location
    and (batch_id = p_batch_id or (batch_id is null and p_batch_id is null));

  insert into stock_levels (tenant_id, product_id, location_id, batch_id, quantity)
  values (p_tenant_id, p_product_id, p_to_location, p_batch_id, p_quantity)
  on conflict (tenant_id, product_id, location_id, batch_id)
  do update set quantity = stock_levels.quantity + excluded.quantity,
                updated_at = now();

  insert into stock_movements (
    tenant_id,
    product_id,
    batch_id,
    from_location,
    to_location,
    quantity,
    direction,
    actor,
    metadata
  )
  values (
    p_tenant_id,
    p_product_id,
    p_batch_id,
    p_from_location,
    p_to_location,
    p_quantity,
    'transfer',
    p_actor,
    jsonb_build_object('method', 'fifo')
  );
end;
$$;

grant execute on function adjust_stock_level(
  uuid,
  uuid,
  uuid,
  uuid,
  uuid,
  int,
  uuid
) to authenticated;

alter table tenants enable row level security;
alter table tenant_users enable row level security;
alter table suppliers enable row level security;
alter table products enable row level security;
alter table product_batches enable row level security;
alter table locations enable row level security;
alter table stock_levels enable row level security;
alter table stock_movements enable row level security;
alter table alerts enable row level security;
alter table subscriptions enable row level security;

create policy "Users see tenant rows"
on tenants
for select using (
  exists (
    select 1 from tenant_users tu
    where tu.tenant_id = tenants.id and tu.user_id = auth.uid()
  )
);

create policy "Tenant members manage"
on tenant_users
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select"
on suppliers
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write"
on suppliers
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select products"
on products
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write products"
on products
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select batches"
on product_batches
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write batches"
on product_batches
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select locations"
on locations
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write locations"
on locations
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select levels"
on stock_levels
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write levels"
on stock_levels
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select movements"
on stock_movements
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped insert movements"
on stock_movements
for insert with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select alerts"
on alerts
for select using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));
create policy "Tenant scoped write alerts"
on alerts
for all using (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()))
with check (tenant_id in (select tenant_id from tenant_users where user_id = auth.uid()));

create policy "Tenant scoped select subscriptions"
on subscriptions
for select using (
  tenant_id in (select tenant_id from tenant_users where user_id = auth.uid())
);


