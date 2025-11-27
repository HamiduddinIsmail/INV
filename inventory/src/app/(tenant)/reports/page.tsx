import { loadReports } from "@/lib/data/reports";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/lib/styles";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Alert } from "@/components/ui/alert";

export default async function ReportsPage() {
  const report = await loadReports();

  if (!report.permitted) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <Alert variant="warning">
          Reporting exports are part of the paid tier. Launch a CHIP-In checkout to unlock this
          area.
        </Alert>
        <form action="/api/payments/chipin/session" method="post">
          <Button type="submit">Subscribe via CHIP-In</Button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500">Export CSV snapshots and audit movements.</p>
        </div>
        <a href="/api/reports/export" className={buttonVariants("secondary")}>
          Download CSV
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock on hand</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>SKU</TH>
                <TH className="text-right">Quantity</TH>
              </TR>
            </THead>
            <TBody>
              {report.stock.map((row) => (
                <TR key={row.sku}>
                  <TD>{row.sku}</TD>
                  <TD className="text-right">{row.quantity}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent movements</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Direction</TH>
                <TH>Quantity</TH>
                <TH>When</TH>
              </TR>
            </THead>
            <TBody>
              {report.movements.map((move) => (
                <TR key={move.id}>
                  <TD className="capitalize">{move.direction}</TD>
                  <TD>{move.quantity}</TD>
                  <TD>{new Date(move.occurred_at).toLocaleString()}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}


