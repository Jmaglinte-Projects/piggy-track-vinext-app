import { calculateDaysInCycle, calculateExpenseAmount } from "@/domain/calculations";
import {
  buildCollections,
  groupByBuyer,
  matchesFilter,
  type SaleFilter,
} from "@/domain/collections";
import { buildBatchReport } from "@/domain/reports";
import { formatCurrency, formatDate, formatWeight } from "@/presentation/formatters";
import type { PiggyTrackData, PigStatus, ExpenseCategory } from "@/domain/entities";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ExpenseBreakdown } from "@/components/expense-breakdown";
import { BatchSelector } from "@/components/batch-selector";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { useFarmDate } from "@/hooks/use-farm-date";

interface DashboardProps {
  data: PiggyTrackData;
  selectedBatchId: string;
  onBatchChange: (id: string) => void;
  onOpenPigs: (filter: PigStatus | "All") => void;
  onOpenExpenses: () => void;
  onOpenFeed: () => void;
  onOpenSales: (filter: SaleFilter, buyerId?: string) => void;
  onOpenReports: () => void;
}
const purchaseIcons: Partial<Record<ExpenseCategory, IconName>> = {
  Feed: "feed",
  Piglets: "pigs",
  Vitamins: "vitamins",
  Medicine: "medicine",
  Vaccines: "vaccines",
};

export function Dashboard({
  data,
  selectedBatchId,
  onBatchChange,
  onOpenPigs,
  onOpenExpenses,
  onOpenFeed,
  onOpenSales,
  onOpenReports,
}: DashboardProps) {
  const today = useFarmDate();
  const report = buildBatchReport(data, selectedBatchId);
  if (!report) return null;
  const {
    batch,
    pigCount,
    soldPigCount,
    totalExpenses,
    receivables,
    totalSales,
    paymentsReceived,
    netProfit,
  } = report;
  const active = data.pigs.filter((p) => p.batchId === batch.id && p.status === "Active");
  const expenses = data.expenses
    .filter((e) => e.batchId === batch.id && !e.superseded)
    .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate))
    .slice(0, 4);
  const rows = buildCollections(data, batch.id, today);
  const buyers = groupByBuyer(rows.filter((row) => row.balance > 0)).length;
  return (
    <>
      <BatchSelector batches={data.batches} selectedBatchId={batch.id} onChange={onBatchChange}>
        <div className="pig-counts" aria-label="Pigs in this batch">
          <Button onClick={() => onOpenPigs("Active")}>{active.length} active</Button> ·{" "}
          <Button onClick={() => onOpenPigs("Sold")}>{soldPigCount} sold</Button> ·{" "}
          <Button onClick={() => onOpenPigs("All")}>{pigCount} total</Button>
        </div>
      </BatchSelector>
      {batch.purchaseCostsReconciled === false && (
        <div className="separation-note warning">
          Purchase costs need review. Totals still use existing Piglets expenses.{" "}
          <Button className="text-button" onClick={onOpenExpenses}>
            View expenses
          </Button>
        </div>
      )}
      {!pigCount && !expenses.length && !rows.length && (
        <p className="quiet">No records in this batch yet.</p>
      )}
      <section className="metrics-grid" aria-label="Batch financial summary">
        <MetricCard
          label="Still to collect"
          icon="wallet"
          amount={receivables}
          hint={buyers ? `${buyers} buyer${buyers === 1 ? "" : "s"}` : "No balances due"}
          onClick={() => onOpenSales("Outstanding")}
        />
        <MetricCard
          label="Collected"
          icon="paid"
          amount={paymentsReceived}
          hint="Payments received"
          onClick={() => onOpenSales("All")}
        />
        <MetricCard
          label="Sales"
          icon="sales"
          amount={totalSales}
          hint={`${rows.length} sale${rows.length === 1 ? "" : "s"}`}
          onClick={() => onOpenSales("All")}
        />
        <MetricCard
          label="Batch expenses"
          icon="receipt"
          amount={totalExpenses}
          hint={`${formatCurrency(report.averageCostPerPig)} per pig`}
          onClick={onOpenExpenses}
        />
      </section>
      <div className="result-line">
        <Icon name="trend" />
        <div>
          <strong>Sales less expenses so far</strong>
          <p>Includes unpaid sales and costs for pigs still being raised.</p>
        </div>
        <strong className={netProfit < 0 ? "attention" : ""}>{formatCurrency(netProfit)}</strong>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <header className="panel-title">
            <h2>Needs attention</h2>
            <Button className="text-button" onClick={() => onOpenSales("Outstanding")}>
              View sales <Icon name="arrow" />
            </Button>
          </header>
          {(["Overdue", "Due today", "Upcoming", "No due date"] as const).map((filter) => {
            const groups = groupByBuyer(rows.filter((row) => matchesFilter(row, filter)));
            if (!groups.length)
              return filter === "Overdue" ? (
                <p className="quiet" key={filter}>
                  No overdue payments
                </p>
              ) : null;
            return (
              <div key={filter}>
                <h3 className={filter === "Overdue" ? "overdue" : "attention"}>
                  <Icon name={filter === "Overdue" ? "overdue" : "calendar"} />
                  {filter}
                </h3>
                {groups.map((group) => (
                  <Button
                    key={group.id}
                    className="ledger-row"
                    onClick={() => onOpenSales(filter, group.id)}
                  >
                    <span>
                      <strong>{group.name}</strong>
                      <small>
                        {group.openCount} sale{group.openCount === 1 ? "" : "s"}
                        {group.due &&
                          ` · ${group.openCount > 1 ? "Oldest due" : "Due"} ${formatDate(group.due)}`}
                      </small>
                    </span>
                    <strong className={filter === "Overdue" ? "overdue" : ""}>
                      {formatCurrency(group.balance)}
                    </strong>
                    <Icon name="chevron" />
                  </Button>
                ))}
              </div>
            );
          })}
        </section>
        <section className="panel">
          <header className="panel-title">
            <h2>
              Active pigs <span className="count">{active.length}</span>
            </h2>
            <Button className="text-button" onClick={() => onOpenPigs("Active")}>
              View pigs <Icon name="arrow" />
            </Button>
          </header>
          {active.slice(0, 4).map((pig) => (
            <Button key={pig.id} className="ledger-row" onClick={() => onOpenPigs("Active")}>
              <span className="purchase-icon">
                <Icon name="pigs" />
              </span>
              <span>
                <strong>{pig.tagNumber}</strong>
                <small>Last recorded weight</small>
              </span>
              <strong>{formatWeight(pig.currentWeight)}</strong>
            </Button>
          ))}
          {!active.length && <p className="quiet">No active pigs in this batch.</p>}
          {active.length > 4 && (
            <Button className="text-button" onClick={() => onOpenPigs("Active")}>
              See all {active.length} active pigs
            </Button>
          )}
          <div className="cycle-stats">
            <div>
              Days in cycle <strong>{calculateDaysInCycle(batch.startDate, batch.endDate)}</strong>
            </div>
            <div>
              Average billable weight <strong>{formatWeight(report.averageSellingWeight)}</strong>
            </div>
            <div>
              Weighted price / kg <strong>{formatCurrency(report.averageSellingPricePerKg)}</strong>
            </div>
            <Button className="text-button" onClick={onOpenReports}>
              Batch report <Icon name="arrow" />
            </Button>
          </div>
        </section>
        <section className="panel">
          <header className="panel-title">
            <h2>Recent purchases</h2>
            <Button className="text-button" onClick={onOpenExpenses}>
              Expenses <Icon name="arrow" />
            </Button>
          </header>
          {expenses.map((expense) => (
            <Button
              className="ledger-row"
              key={expense.id}
              onClick={expense.category === "Feed" ? onOpenFeed : onOpenExpenses}
            >
              <span className="purchase-icon">
                <Icon name={purchaseIcons[expense.category] ?? "receipt"} />
              </span>
              <span>
                <strong>{expense.description || expense.category}</strong>
                <small>{formatDate(expense.expenseDate)}</small>
              </span>
              <strong>{formatCurrency(calculateExpenseAmount(expense))}</strong>
            </Button>
          ))}
          {!expenses.length && <p className="quiet">No purchases in this batch.</p>}
        </section>
        <ExpenseBreakdown report={report}>
          <Button className="text-button" onClick={onOpenFeed}>
            Feed <Icon name="arrow" />
          </Button>
        </ExpenseBreakdown>
      </div>
    </>
  );
}
