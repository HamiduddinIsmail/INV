-- Backfill supplier_id for existing products based on their most recent batch
-- This script updates products that don't have a supplier_id set yet
-- by using the supplier from their most recent product_batch

update products p
set supplier_id = (
  select pb.supplier_id
  from product_batches pb
  where pb.product_id = p.id
    and pb.tenant_id = p.tenant_id
    and pb.supplier_id is not null
  order by pb.received_at desc
  limit 1
)
where p.supplier_id is null
  and exists (
    select 1
    from product_batches pb
    where pb.product_id = p.id
      and pb.tenant_id = p.tenant_id
      and pb.supplier_id is not null
  );

-- Optional: Show summary of updated products
-- Uncomment to see how many products were updated:
-- select 
--   count(*) as products_updated,
--   count(distinct supplier_id) as unique_suppliers_assigned
-- from products
-- where supplier_id is not null;

