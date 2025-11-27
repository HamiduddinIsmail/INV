import { loadDashboard } from "@/lib/data/dashboard";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const data = await loadDashboard();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Inventory overview</h1>
        <p className="text-sm text-slate-500">
          Real-time visibility into your mini-warehouse and shelf stock.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tracked SKUs" value={data.stockSummary.length} />
        <StatCard
          label="Low stock alerts"
          value={data.alerts.lowStock.length}
          variant={data.alerts.lowStock.length ? "danger" : "default"}
        />
        <StatCard
          label="Expiring soon"
          value={data.alerts.expiring.length}
          variant={data.alerts.expiring.length ? "warning" : "default"}
        />
        <StatCard label="FIFO compliant" value="100%" delta="Enforced at checkout" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="mb-2">
            <CardTitle>Stock on hand</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <THead>
                <TR>
                  <TH>SKU</TH>
                  <TH className="text-right">Total Stock</TH>
                </TR>
              </THead>
              <TBody>
                {data.stockSummary.map((row) => (
                  <TR key={row.sku}>
                    <TD className="font-medium text-slate-900">{row.sku}</TD>
                    <TD className="text-right">
                      {row.quantity.toLocaleString()} {row.unit}
                    </TD>
                  </TR>
                ))}
                {!data.stockSummary.length && (
                  <TR>
                    <TD colSpan={2} className="text-center text-slate-500">
                      No stock yet. Receive your first shipment to see data here.
                    </TD>
                  </TR>
                )}
              </TBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.alerts.lowStock.map((alert) => (
              <div key={`${alert.sku}-low`} className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{alert.sku}</p>
                  <p className="text-xs text-slate-500">
                    {alert.quantity} on hand · min {alert.minStock}
                  </p>
                </div>
                <Badge variant="danger">Low stock</Badge>
              </div>
            ))}

            {data.alerts.expiring.map((alert) => (
              <div key={`${alert.sku}-${alert.expiryDate}`} className="flex justify-between">
                <div>
                  <p className="font-medium text-slate-900">{alert.sku}</p>
                  <p className="text-xs text-slate-500">
                    Expires {formatDate(alert.expiryDate)} · {alert.qty} units
                  </p>
                </div>
                <Badge variant="warning">Expiring</Badge>
              </div>
            ))}

            {!data.alerts.lowStock.length && !data.alerts.expiring.length && (
              <p className="text-sm text-slate-500">All clear. No active alerts.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent batches</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.recentBatches.map((batch) => (
              <div key={batch.id} className="rounded-lg border border-slate-100 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-900">
                    {batch.product?.sku} · {batch.product?.name}
                  </p>
                  <span className="text-xs text-slate-500">{batch.qty_available} units</span>
                </div>
                <p className="text-xs text-slate-500">Batch {batch.batch_no}</p>
                {batch.expiry_date && (
                  <p className="text-xs text-amber-600">Expires {formatDate(batch.expiry_date)}</p>
                )}
              </div>
            ))}
            {!data.recentBatches.length && (
              <p className="text-sm text-slate-500">No batches logged yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


