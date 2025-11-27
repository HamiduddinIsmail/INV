import { loadReceivingOptions } from "@/lib/data/options";
import { ReceivingForm } from "@/components/receiving/ReceivingForm";

export default async function ReceivingPage({
  searchParams,
}: {
  searchParams?: { supplierId?: string };
}) {
  const defaultSupplierId = searchParams?.supplierId;
  const options = await loadReceivingOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Receive goods</h1>
        <p className="text-sm text-slate-500">
          Scan QR codes or fill the form to capture supplier, SKU, batch, and quantity.
        </p>
      </div>
      <ReceivingForm
        suppliers={options.suppliers.map((supplier) => ({
          id: supplier.id,
          label: supplier.name,
        }))}
        defaultSupplierId={defaultSupplierId}
        products={options.products.map((product) => ({
          id: product.id,
          label: product.name,
          sku: product.sku,
          unit: product.unit,
          barcode: product.barcode ?? undefined,
        }))}
        locations={options.locations.map((location) => ({
          id: location.id,
          label: location.label,
        }))}
      />
    </div>
  );
}


