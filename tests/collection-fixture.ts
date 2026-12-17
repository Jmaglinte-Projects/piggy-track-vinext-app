import type { PiggyTrackData, Payment } from "@/domain/entities";

export function collectionFixture(): PiggyTrackData {
  const batchId = "cycle";
  const batch = {
    id: batchId,
    name: "June 2026",
    startDate: "2026-06-05",
    endDate: null,
    status: "Active" as const,
    notes: "",
    createdAt: "",
    updatedAt: "",
    purchaseCostsReconciled: true,
  };
  const pigs = Array.from({ length: 6 }, (_, i) => ({
    id: String(i),
    tagNumber: `Pig 0${i + 1}`,
    batchId,
    status: i < 5 ? ("Sold" as const) : ("Active" as const),
    purchaseWeight: 18,
    purchasePrice: 3500,
    currentWeight: [80, 96, 82, 85, 81, 40][i],
    notes: "",
  }));
  const cost = { batchId, notes: "", quantity: 1, unit: "item", expenseDate: "2026-11-25" };
  return {
    batches: [batch],
    pigs,
    buyers: ["A", "B", "C"].map((id) => ({
      id,
      name: "Buyer " + id,
      contactInformation: "",
      notes: "",
    })),
    sales: pigs.slice(0, 5).map((pig, i) => ({
      id: "sale-" + i,
      pigId: pig.id,
      buyerId: ["A", "A", "B", "B", "C"][i],
      batchId,
      actualWeight: pig.currentWeight,
      weightDeduction: 1,
      pricePerKg: [190, 180, 185, 185, 190][i],
      saleDate: i % 2 ? "2026-12-09" : "2026-12-03",
      paymentDueDate: i % 2 ? "2026-12-16" : "2026-12-10",
      notes: "",
    })),
    payments: [],
    expenses: [
      {
        ...cost,
        category: "Feed",
        feedType: "Finisher",
        id: "feed",
        description: "Finisher feed",
        unitPrice: 46103,
        expenseDate: "2026-12-04",
      },
      {
        ...cost,
        category: "Vitamins",
        id: "vitamins",
        description: "Vitamin supplement",
        unitPrice: 1887,
      },
      {
        ...cost,
        category: "Medicine",
        id: "medicine",
        description: "Dewormer",
        unitPrice: 420,
        expenseDate: "2026-11-19",
      },
      ...pigs.map((pig) => ({
        ...cost,
        category: "Piglets" as const,
        pigId: pig.id,
        id: "expense-" + pig.id,
        description: "Purchase of " + pig.tagNumber,
        unitPrice: pig.purchasePrice,
        expenseDate: batch.startDate,
      })),
    ],
    investments: [
      {
        name: "Pen repairs",
        category: "Construction",
        amount: 17760,
        id: "setup",
        investmentDate: batch.startDate,
        notes: "",
      },
    ],
  };
}

export const partial: Payment = {
  id: "payment",
  saleId: "sale-1",
  amount: 5000,
  paymentDate: "2026-12-17",
  paymentMethod: "Cash",
  notes: "",
};
