import type { ExpenseCategory } from "@/domain/entities";
import type { BatchReport } from "@/domain/reports";
import { formatCurrency, formatPercent } from "@/presentation/formatters";

const colors: Record<ExpenseCategory, string> = {
  Feed: "#36735c",
  Piglets: "#cc794a",
  Vitamins: "#b88c2d",
  Medicine: "#647ecc",
  Vaccines: "#237686",
  Labor: "#8c5f42",
  Transportation: "#905988",
  Water: "#3971a4",
  Electricity: "#9a711a",
  "Pig House Repair": "#78894e",
  Other: "#757671",
};
export function ExpenseBreakdown({
  report,
  children,
}: {
  report: BatchReport;
  children?: React.ReactNode;
}) {
  return (
    <section className="panel">
      <header className="panel-title">
        <h2>Expenses by category</h2>
        {children}
      </header>
      {report.expenseBreakdown.length === 0 && (
        <p className="quiet">No expenses recorded in this batch.</p>
      )}
      {report.expenseBreakdown.map(({ category, amount }) => {
        const percent = report.totalExpenses ? (amount / report.totalExpenses) * 100 : 0;
        return (
          <div className="cost" key={category}>
            <div>
              <span>{category}</span>
              <strong>{formatCurrency(amount)}</strong>
              <span>{formatPercent(percent)}</span>
            </div>
            <div className="cost-track">
              <span style={{ backgroundColor: colors[category], width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
