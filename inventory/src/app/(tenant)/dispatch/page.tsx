import { loadDispatchView } from "@/lib/data/inventory";
import { DispatchBoard } from "@/components/dispatch/DispatchBoard";

export default async function DispatchPage() {
  const data = await loadDispatchView();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dispatch & Shelves</h1>
        <p className="mt-2 text-sm text-slate-600">
          Move stock from warehouse to shelves for customer sales. The system automatically suggests batches with the earliest expiry dates first (FIFO) to ensure freshness.
        </p>
      </div>
      <DispatchBoard stock={data.stock} suppliers={data.suppliers} shelves={data.shelves} />
    </div>
  );
}


