export type RoleName = "staff" | "manager" | "admin";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: "active" | "suspended";
  country?: string | null;
  created_at: string;
}

export interface TenantUser {
  id: string;
  tenant_id: string;
  user_id?: string | null;
  role_id: string;
  email: string;
  status: string;
  invited_by?: string | null;
  created_at: string;
}

export type SupplierStatus = "active" | "on_hold" | "archived";

export interface Supplier {
  id: string;
  tenant_id: string;
  name: string;
  contact?: {
    phone?: string;
    email?: string;
    address?: string;
    pic?: string;
  } | null;
  status: SupplierStatus;
  category?: string | null;
  compliance_expiry?: string | null;
  notes?: string | null;
  tags?: string[] | null;
  created_at: string;
}

export interface Product {
  id: string;
  tenant_id: string;
  sku: string;
  name: string;
  description?: string | null;
  unit?: string | null;
  min_stock?: number | null;
  image_url?: string | null;
  barcode?: string | null;
  supplier_id?: string | null;
}

export interface ProductUnitConversion {
  id: string;
  tenant_id: string;
  product_id: string;
  from_unit: string;
  to_unit: string;
  conversion_rate: number; // 1 from_unit = conversion_rate to_unit
  created_at: string;
}

export interface ProductBatch {
  id: string;
  tenant_id: string;
  product_id: string;
  batch_no: string;
  expiry_date?: string | null;
  manufactured_date?: string | null;
  received_at: string;
  qty_received: number;
  qty_available: number;
  supplier_id?: string | null;
  unit?: string | null;
}

export interface Location {
  id: string;
  tenant_id: string;
  code: string;
  label: string;
  type: "mini-warehouse" | "shelf" | "chiller";
}

export interface StockLevel {
  id: string;
  tenant_id: string;
  product_id: string;
  location_id: string;
  batch_id?: string | null;
  quantity: number;
  unit?: string | null;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  tenant_id: string;
  product_id: string;
  batch_id?: string | null;
  from_location?: string | null;
  to_location?: string | null;
  quantity: number;
  direction: "inbound" | "outbound" | "transfer";
  actor: string;
  metadata?: Record<string, unknown>;
  occurred_at: string;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  chipin_reference: string;
  plan_id: string;
  status: "active" | "inactive" | "past_due" | "canceled";
  renews_at?: string | null;
}


