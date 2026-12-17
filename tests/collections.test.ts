import assert from "node:assert/strict";
import { test } from "node:test";
import { PiggyTrackApplication, PaymentReviewError } from "@/application/piggy-track-application";
import type {
  PiggyTrackRepository,
  WorkspaceSnapshot,
  PaymentInput,
} from "@/application/ports/piggy-track-repository";
import {
  buildCollections,
  validateSaleDetails,
  collectionTotals,
  groupByBuyer,
  matchesFilter,
  validatePaymentAmount,
} from "@/domain/collections";
import { buildBatchReport } from "@/domain/reports";
import { calculateBillableWeight } from "@/domain/calculations";
import { farmDate } from "@/presentation/formatters";
import { collectionFixture, partial } from "./collection-fixture";

const today = "2026-12-17";
test("Manila calendar rolls over at local midnight and settled sales have no due warning", () => {
  const data = collectionFixture();
  assert.equal(farmDate(new Date("2026-12-16T15:59:59Z")), "2026-12-16");
  assert.equal(farmDate(new Date("2026-12-16T16:00:00Z")), today);
  const rows = buildCollections(data, "cycle", "2026-12-16");
  assert.equal(rows.filter((r) => matchesFilter(r, "Due today")).length, 2);
  assert.equal(rows.filter((r) => matchesFilter(r, "Overdue")).length, 3);
  assert.equal(
    buildCollections(data, "cycle", "2026-12-01").filter((r) => matchesFilter(r, "Upcoming"))
      .length,
    5,
  );
  data.sales[0].paymentDueDate = "";
  data.payments = [{ ...partial, amount: 17100 }];
  const settled = buildCollections(data, "cycle", today);
  assert.equal(settled.find((r) => r.sale.id === "sale-0")?.timing, "No due date");
  assert.equal(settled.find((r) => matchesFilter(r, "Paid"))?.timing, null);
  assert.equal(settled.filter((r) => matchesFilter(r, "Outstanding")).length, 4);
  assert.equal(settled.filter((r) => matchesFilter(r, "Overdue")).length, 3);
});
test("batch sales stay distinct by buyer ID and only payments on that sale reduce its balance", () => {
  const data = collectionFixture();
  data.batches[0].status = "Completed";
  data.buyers[1].name = data.buyers[0].name;
  data.sales.push({ ...data.sales[0], id: "outside", batchId: "other" });
  data.payments.push({ ...partial, saleId: "outside", id: "elsewhere" });
  const rows = buildCollections(data, "cycle", today);
  assert.equal(rows.length, 5);
  assert.deepEqual(
    groupByBuyer(rows.filter((r) => r.timing === "Overdue")).map((g) => [g.id, g.balance]),
    [
      ["A", 32110],
      ["B", 30525],
      ["C", 15200],
    ],
  );
  assert.equal(collectionTotals(rows).balance, 77835);
  data.payments.push(partial);
  const updated = buildCollections(data, "cycle", today);
  assert.deepEqual(collectionTotals(updated), { amount: 77835, paid: 5000, balance: 72835 });
  assert.equal(updated.find((r) => r.state === "Partly paid")?.balance, 12100);
  assert.equal(groupByBuyer(updated).find((g) => g.id === "A")?.balance, 27110);
  data.sales[4].paymentDueDate = "2026-12-04";
  assert.equal(groupByBuyer(buildCollections(data, "cycle", today))[0].id, "C");
  data.payments.push({ ...partial, saleId: "sale-2", amount: 14986, id: "legacy" });
  assert.equal(collectionTotals(buildCollections(data, "cycle", today)).balance, 72835 - 14985);
  assert.equal(buildBatchReport(data, "cycle")?.receivables, 72835 - 14985);
});
test("weighted rates and batch margins exclude farm investments and replaced expenses", () => {
  const data = collectionFixture();
  data.expenses.push({ ...data.expenses[3], id: "old", superseded: true });
  const report = buildBatchReport(data, "cycle")!;
  assert.equal(calculateBillableWeight(data.sales[1]), 95);
  assert.equal(report.totalSales, 77835);
  assert.equal(report.averageSellingPricePerKg, 77835 / 419);
  assert.equal(report.averageSellingPricePerKg.toFixed(2), "185.76");
  assert.equal(report.totalExpenses, 69410);
  assert.equal(report.netProfit, 8425);
  assert.equal(report.pigCount, 6);
  assert.equal(report.soldPigCount, 5);
  assert.equal(report.feedCost, 46103);
  data.sales = [];
  assert.equal(buildBatchReport(data, "cycle")?.averageSellingPricePerKg, 0);
});
test("rejects invalid payment amounts before writing", () => {
  for (const invalid of [0, -1, NaN, Infinity, 1.001, 12.01])
    assert.throws(() => validatePaymentAmount(invalid, 12));
  assert.doesNotThrow(() => validatePaymentAmount(0.01, 0.01));
});
async function setup() {
  const farm: WorkspaceSnapshot = {
    farmId: "farm",
    farmName: "Sample",
    farmRole: "Owner",
    data: collectionFixture(),
    farms: [],
    members: [],
  };
  const state = { writes: 0, fail: false, failRefresh: false };
  const repo = {
    loadWorkspace: async (id?: string) => {
      if (id) assert.equal(id, "farm");
      if (state.writes && state.failRefresh) throw new Error("Offline");
      return structuredClone(farm);
    },
    savePayment: async (input: PaymentInput) => {
      if (state.fail) throw new Error("Save failed");
      const payment = { ...input, id: String(++state.writes) };
      farm.data.payments.push(payment);
      return payment;
    },
  } as PiggyTrackRepository;
  const app = new PiggyTrackApplication(repo, {
    getPreferredFarmId: () => "farm",
    setPreferredFarmId: () => {},
  });
  await app.loadWorkspace();
  return { app, farm, state };
}
test("a failed save can be retried and a rapid double submission writes only once", async () => {
  const { app, state } = await setup();
  state.fail = true;
  await assert.rejects(app.savePayment(partial), /Save failed/);
  state.fail = false;
  const first = app.savePayment(partial);
  await assert.rejects(app.savePayment(partial), /already/);
  assert.equal(buildBatchReport((await first).data, "cycle")?.receivables, 72835);
  assert.equal(state.writes, 1);
  await assert.rejects(app.savePayment({ ...partial, amount: 12100.01 }), /exceeds/);
  const result = await app.savePayment({ ...partial, amount: 12100 });
  assert.equal(result.data.payments.length, 2);
  assert.equal(buildBatchReport(result.data, "cycle")?.receivables, 60735);
});
test("rechecks sale, balance and membership before committing", async () => {
  const { app, farm, state } = await setup();
  farm.data.payments.push(partial);
  await assert.rejects(app.savePayment(partial), PaymentReviewError);
  farm.data.sales[1].buyerId = "C";
  await assert.rejects(app.savePayment(partial), PaymentReviewError);
  farm.farmRole = "Viewer";
  await assert.rejects(app.savePayment(partial), /read-only/);
  assert.equal(state.writes, 0);
});
test("a confirmed payment survives refresh failure without duplicate submission", async () => {
  const { app, state } = await setup();
  state.failRefresh = true;
  const result = await app.savePayment(partial);
  assert.equal(result.data.payments.length, 1);
  assert.equal(buildBatchReport(result.data, "cycle")?.paymentsReceived, 5000);
  assert.equal(state.writes, 1);
});

test("sale entry rejects early dues and excessive deductions without disallowing same-day sales", () => {
  const sale = collectionFixture().sales[1];
  assert.throws(() => validateSaleDetails({ ...sale, paymentDueDate: "2026-12-01" }), /due date/);
  assert.throws(() => validateSaleDetails({ ...sale, weightDeduction: 97 }), /Deduction/);
  assert.doesNotThrow(() =>
    validateSaleDetails({ ...sale, paymentDueDate: sale.saleDate, weightDeduction: 96 }),
  );
});

test("a confirmed feed purchase stays a single ledger entry after a refresh failure", async () => {
  const data = collectionFixture();
  let saved = false;
  const repo: Pick<PiggyTrackRepository, "loadWorkspace" | "saveExpense"> = {
    loadWorkspace: async () => {
      if (saved) throw new Error("Offline");
      return {
        farmId: "farm",
        farmName: "Sample",
        farmRole: "Owner",
        farms: [],
        members: [],
        data,
      };
    },
    saveExpense: async () => {
      saved = true;
      return { ...data.expenses[0], unitPrice: 1000 };
    },
  };
  const app = new PiggyTrackApplication(repo as PiggyTrackRepository, {
    getPreferredFarmId: () => "farm",
    setPreferredFarmId: () => {},
  });
  await app.loadWorkspace();
  const result = await app.saveExpense({ ...data.expenses[0], unitPrice: 1000 }, "feed");
  assert.equal(buildBatchReport(result.data, "cycle")?.feedCost, 1000);
  assert.equal(result.data.expenses.length, data.expenses.length);
});
