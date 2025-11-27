-- PREVIEW QUERY: Check which products will be updated and their suppliers
-- Run this FIRST to see what will happen before running the actual update
-- This is a safe read-only query

select 
  p.id as product_id,
  p.sku,
  p.name as product_name,
  pb.supplier_id as will_be_assigned_supplier_id,
  s.name as supplier_name,
  pb.received_at as most_recent_batch_date,
  pb.batch_no as most_recent_batch_no
from products p
inner join lateral (
  select pb.supplier_id, pb.received_at, pb.batch_no
  from product_batches pb
  where pb.product_id = p.id
    and pb.tenant_id = p.tenant_id
    and pb.supplier_id is not null
  order by pb.received_at desc
  limit 1
) pb on true
left join suppliers s on s.id = pb.supplier_id
where p.supplier_id is null
order by p.sku;

-- Summary counts:
-- select 
--   count(*) as products_to_update,
--   count(distinct pb.supplier_id) as unique_suppliers_to_assign
-- from products p
-- inner join lateral (
--   select pb.supplier_id
--   from product_batches pb
--   where pb.product_id = p.id
--     and pb.tenant_id = p.tenant_id
--     and pb.supplier_id is not null
--   order by pb.received_at desc
--   limit 1
-- ) pb on true
-- where p.supplier_id is null;

