import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { Modal } from "@/features/shared/modal";
import { FeedModal } from "@/features/feed/feed-page";
import { ExpenseModal } from "@/features/expenses/expenses-page";
import { PaymentModal, SaleModal } from "@/features/sales/sales-page";
import { buildCollections } from "@/domain/collections";
import { formatCurrency, formatDate, formatWeight } from "@/presentation/formatters";
import { useFarmDate } from "@/hooks/use-farm-date";
import type { PiggyTrackState } from "@/hooks/use-piggy-track";
import type { Batch, PiggyTrackData } from "@/domain/entities";

const choices = {
  "Feed purchase": "feed",
  "Other expense": "receipt",
  Weight: "weight",
  Sale: "sales",
  Payment: "wallet",
} satisfies Record<string, IconName>;
type Choice = keyof typeof choices;

export function QuickRecord({
  batch,
  data,
  store,
  close,
  openBuyers,
  editPig,
}: {
  batch: Batch;
  data: PiggyTrackData;
  store: PiggyTrackState;
  close: () => void;
  openBuyers: () => void;
  editPig: (id: string) => void;
}) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [saleId, setSaleId] = useState("");
  const today = useFarmDate();
  const active = data.pigs.filter((p) => p.batchId === batch.id && p.status === "Active");
  const open = buildCollections(data, batch.id, today).filter((row) => row.balance > 0);
  const payment = open.find((row) => row.sale.id === saleId);
  const props = { selectedBatchId: batch.id, saving: store.saving, onClose: close };
  const expenseProps = {
    ...props,
    batches: data.batches,
    onSave: store.saveExpense,
    expense: "new" as const,
  };
  if (choice === "Feed purchase") return <FeedModal {...expenseProps} />;
  if (choice === "Other expense") return <ExpenseModal {...expenseProps} />;
  if (choice === "Sale")
    return (
      <SaleModal
        {...props}
        data={data}
        sale="new"
        onSave={store.saveSale}
        onOpenBuyers={openBuyers}
      />
    );
  if (payment)
    return (
      <PaymentModal
        row={payment}
        saving={store.saving}
        onSave={store.savePayment}
        onClose={close}
      />
    );
  return (
    <Modal
      variant="sheet"
      title={
        choice === "Weight" ? "Choose a pig" : choice === "Payment" ? "Choose a sale" : "Add record"
      }
      description={batch.name}
      onClose={close}
    >
      <div className="quick-options">
        {!choice &&
          (Object.keys(choices) as Choice[]).map((option) => (
            <Button key={option} onClick={() => setChoice(option)}>
              <Icon name={choices[option]} />
              {option}
              <Icon name="chevron" />
            </Button>
          ))}
        {choice === "Weight" &&
          (active.length ? (
            active.map((pig) => (
              <Button key={pig.id} onClick={() => editPig(pig.id)}>
                <Icon name="pigs" />
                {pig.tagNumber} · {formatWeight(pig.currentWeight)}
                <Icon name="chevron" />
              </Button>
            ))
          ) : (
            <p>No active pigs in this batch.</p>
          ))}
        {choice === "Payment" &&
          (open.length ? (
            open.map((row) => (
              <Button key={row.sale.id} onClick={() => setSaleId(row.sale.id)}>
                <span>
                  {row.buyer} · {row.pig}
                  <small>Sold {formatDate(row.sale.saleDate)}</small>
                </span>
                <strong>{formatCurrency(row.balance)}</strong>
              </Button>
            ))
          ) : (
            <p>No outstanding payments in this batch.</p>
          ))}
        {choice && <Button onClick={() => setChoice(null)}>Back to records</Button>}
      </div>
    </Modal>
  );
}
