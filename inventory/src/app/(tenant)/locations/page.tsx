import { loadStorageView } from "@/lib/data/inventory";
import { StorageBoard } from "@/components/storage/StorageBoard";
import { AddLocationToggle } from "@/components/storage/AddLocationToggle";

export default async function LocationsPage() {
  const data = await loadStorageView();

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Location Management</h1>
          <p className="mt-2 text-sm text-slate-500">
            Create and manage warehouse locations. Generate QR codes per bay and link them to SKU positions.
          </p>
        </div>
        <div className="flex-shrink-0">
          <AddLocationToggle />
        </div>
      </div>
      <StorageBoard locations={data.locations} />
    </div>
  );
}

