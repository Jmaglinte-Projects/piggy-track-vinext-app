import {
  calculateOutstandingBalance,
  calculatePaymentsReceived,
  calculateSaleTotal,
} from "@/domain/calculations";
import type { Payment, PiggyTrackData, PigSale } from "@/domain/entities";

export type SaleFilter =
  | "All"
  | "Outstanding"
  | "Overdue"
  | "Paid"
  | "Due today"
  | "Upcoming"
  | "No due date";

function timing(due: string, today: string) {
  if (!due) return "No due date";
  if (due < today) return "Overdue";
  return due === today ? "Due today" : "Upcoming";
}

export function buildCollections(data: PiggyTrackData, batchId: string, today: string) {
  const payments = new Map<string, Payment[]>();
  for (const payment of data.payments) {
    const list = payments.get(payment.saleId) ?? [];
    list.push(payment);
    payments.set(payment.saleId, list);
  }
  const buyers = new Map(data.buyers.map((b) => [b.id, b.name]));
  const pigs = new Map(data.pigs.map((p) => [p.id, p.tagNumber]));
  return data.sales
    .filter((s) => s.batchId === batchId)
    .map((sale) => {
      const history = (payments.get(sale.id) ?? []).sort((a, b) =>
        b.paymentDate.localeCompare(a.paymentDate),
      );
      const balance = calculateOutstandingBalance(sale, history);
      const paid = calculatePaymentsReceived(history);
      return {
        sale,
        history,
        balance,
        paid,
        amount: calculateSaleTotal(sale),
        buyer: buyers.get(sale.buyerId) ?? "Unknown buyer",
        pig: pigs.get(sale.pigId) ?? "Unknown pig",
        state: balance === 0 ? "Paid" : paid > 0 ? "Partly paid" : "Unpaid",
        timing: balance > 0 ? timing(sale.paymentDueDate, today) : null,
      };
    })
    .sort((a, b) => b.sale.saleDate.localeCompare(a.sale.saleDate));
}
export type CollectionRow = ReturnType<typeof buildCollections>[number];

export function matchesFilter(row: CollectionRow, filter: SaleFilter) {
  if (filter === "All") return true;
  if (filter === "Outstanding") return row.balance > 0;
  if (filter === "Paid") return row.balance === 0;
  return row.timing === filter;
}

export function collectionTotals(rows: CollectionRow[]) {
  return rows.reduce(
    (total, row) => ({
      amount: total.amount + row.amount,
      paid: total.paid + row.paid,
      balance: total.balance + row.balance,
    }),
    { amount: 0, paid: 0, balance: 0 },
  );
}

export function groupByBuyer(rows: CollectionRow[]) {
  const groups = new Map<string, CollectionRow[]>();
  for (const row of rows) {
    const list = groups.get(row.sale.buyerId) ?? [];
    list.push(row);
    groups.set(row.sale.buyerId, list);
  }
  return Array.from(groups, ([id, sales]) => {
    const open = sales.filter((s) => s.balance > 0);
    const oldest = open
      .filter((s) => s.sale.paymentDueDate)
      .sort((a, b) => a.sale.paymentDueDate.localeCompare(b.sale.paymentDueDate))[0];
    return {
      id,
      name: sales[0].buyer,
      sales,
      openCount: open.length,
      balance: collectionTotals(sales).balance,
      due: oldest?.sale.paymentDueDate,
      timing: oldest?.timing ?? (open.length ? "No due date" : null),
    };
  }).sort(
    (a, b) =>
      Number(!a.openCount) - Number(!b.openCount) ||
      (a.due ?? "z").localeCompare(b.due ?? "z") ||
      a.name.localeCompare(b.name),
  );
}

export function validatePaymentAmount(amount: number, balance: number) {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.0001
  )
    throw new Error("Enter a positive payment with at most two decimal places.");
  if (amount > balance) throw new Error("Payment exceeds the outstanding balance.");
}

export function paymentBalance(sale: PigSale, payments: Payment[], editingId?: string) {
  return calculateOutstandingBalance(
    sale,
    payments.filter((p) => p.id !== editingId),
  );
}

export function validateSaleDetails(
  sale: Pick<PigSale, "saleDate" | "paymentDueDate" | "actualWeight" | "weightDeduction">,
) {
  if (!sale.saleDate || !sale.paymentDueDate || sale.paymentDueDate < sale.saleDate)
    throw new Error("The due date must be on or after the sale date.");
  if (sale.weightDeduction > sale.actualWeight)
    throw new Error("Deduction cannot exceed the actual weight.");
}
