import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface ProductWithStock {
  id: string;
  sku: string;
  name: string;
  unit: string | null;
  stock_total: number;
  stock_unit: string;
  stock_by_location?: Array<{ location: string; quantity: number; unit: string }>;
}

export const loadProductsWithStock = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  // Use a direct query to calculate stock totals
  const { data: products } = await supabase
    .from("products")
    .select("*")
    .eq("tenant_id", ctx.tenantId)
    .order("sku");

  if (!products || products.length === 0) {
    return [];
  }

  // Get stock levels for all products with product info
  const { data: stockLevelsData } = await supabase
    .from("stock_levels")
    .select(`
      product_id,
      quantity,
      unit,
      products (
        id,
        unit
      )
    `)
    .eq("tenant_id", ctx.tenantId);

  // Transform the data to a simpler format
  const stockLevels = stockLevelsData?.map((sl: any) => ({
    product_id: sl.product_id,
    quantity: sl.quantity,
    unit: sl.unit,
    baseUnit: sl.products?.unit || "pcs",
  })) || [];

  // Get all conversions
  const { data: conversions } = await supabase
    .from("product_unit_conversions")
    .select("product_id, from_unit, to_unit, conversion_rate")
    .eq("tenant_id", ctx.tenantId);

  // Build conversion map
  const conversionMap = new Map<string, Map<string, number>>();
  conversions?.forEach((conv) => {
    if (!conversionMap.has(conv.product_id)) {
      conversionMap.set(conv.product_id, new Map());
    }
    const productConversions = conversionMap.get(conv.product_id)!;
    productConversions.set(`${conv.from_unit}->${conv.to_unit}`, conv.conversion_rate);
    productConversions.set(`${conv.to_unit}->${conv.from_unit}`, 1.0 / conv.conversion_rate);
  });

  // Calculate stock totals for each product
  const stockByProduct = new Map<string, number>();
  const baseUnits = new Map<string, string>();

  products.forEach((product) => {
    const baseUnit = product.unit || "pcs";
    baseUnits.set(product.id, baseUnit);
    stockByProduct.set(product.id, 0);
  });

  stockLevels.forEach((sl) => {
    const productId = sl.product_id;
    const baseUnit = sl.baseUnit || baseUnits.get(productId) || "pcs";
    const stockUnit = sl.unit || baseUnit;
    const quantity = sl.quantity || 0;

    if (stockUnit === baseUnit || !stockUnit) {
      // Already in base unit
      stockByProduct.set(productId, (stockByProduct.get(productId) || 0) + quantity);
    } else {
      // Need to convert to base unit
      const productConversions = conversionMap.get(productId);
      let convertedQuantity = quantity;

      if (productConversions) {
        // Try direct conversion: stockUnit -> baseUnit
        // Example: if conversion is "carton -> pcs" with rate 12, lookup "carton->pcs"
        const directRate = productConversions.get(`${stockUnit}->${baseUnit}`);
        if (directRate !== undefined && directRate !== null) {
          convertedQuantity = quantity * directRate;
        } else {
          // Try reverse conversion: baseUnit -> stockUnit, then invert
          // Example: if conversion is "pcs -> carton" with rate 0.0833, lookup "pcs->carton"
          const reverseRate = productConversions.get(`${baseUnit}->${stockUnit}`);
          if (reverseRate !== undefined && reverseRate !== null) {
            convertedQuantity = quantity / reverseRate;
          } else {
            // No direct or reverse conversion found
            // This shouldn't happen if conversions are set up correctly
            console.warn(
              `No conversion found from ${stockUnit} to ${baseUnit} for product ${productId}. Using quantity as-is.`,
            );
            convertedQuantity = quantity;
          }
        }
      } else {
        // No conversions defined for this product
        convertedQuantity = quantity;
      }

      stockByProduct.set(productId, (stockByProduct.get(productId) || 0) + convertedQuantity);
    }
  });

  // Get stock by location for all products
  const { data: stockByLocationData } = await supabase
    .from("stock_levels")
    .select(`
      product_id,
      quantity,
      unit,
      location:locations(id, label, type)
    `)
    .eq("tenant_id", ctx.tenantId)
    .gt("quantity", 0);

  // Group stock by product and location
  const stockByProductLocation = new Map<string, Array<{ location: string; quantity: number; unit: string }>>();
  
  stockByLocationData?.forEach((sl: any) => {
    const productId = sl.product_id;
    const locationLabel = sl.location?.label || "Unknown";
    const quantity = sl.quantity || 0;
    const unit = sl.unit || baseUnits.get(productId) || "pcs";
    
    if (!stockByProductLocation.has(productId)) {
      stockByProductLocation.set(productId, []);
    }
    
    const locations = stockByProductLocation.get(productId)!;
    const existingLocation = locations.find(loc => loc.location === locationLabel);
    
    if (existingLocation) {
      existingLocation.quantity += quantity;
    } else {
      locations.push({ location: locationLabel, quantity, unit });
    }
  });

  return products.map((product) => ({
    ...product,
    stock_total: Math.round(stockByProduct.get(product.id) || 0),
    stock_unit: baseUnits.get(product.id) || "pcs",
    stock_by_location: stockByProductLocation.get(product.id) || [],
  }));
};

export interface StockByLocation {
  batch_id: string | null;
  batch_no: string | null;
  expiry_date: string | null;
  location_id: string;
  location_label: string;
  location_type: string;
  quantity: number;
  unit: string | null;
}

export const loadProductStockByLocation = async (productId: string) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const { data: stockLevels, error } = await supabase
    .from("stock_levels")
    .select(
      `
      batch_id,
      quantity,
      unit,
      location:locations(id, label, type),
      batch:product_batches(batch_no, expiry_date)
    `,
    )
    .eq("tenant_id", ctx.tenantId)
    .eq("product_id", productId)
    .gt("quantity", 0)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error loading stock by location:", error);
    return [];
  }

  // Transform the data
  const stockByLocation: StockByLocation[] =
    stockLevels?.map((sl: any) => ({
      batch_id: sl.batch_id,
      batch_no: sl.batch?.batch_no || null,
      expiry_date: sl.batch?.expiry_date || null,
      location_id: sl.location?.id || "",
      location_label: sl.location?.label || "Unknown",
      location_type: sl.location?.type || "unknown",
      quantity: sl.quantity || 0,
      unit: sl.unit || null,
    })) || [];

  return stockByLocation;
};

