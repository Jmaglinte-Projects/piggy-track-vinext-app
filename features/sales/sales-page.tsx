"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFarmDate } from "@/hooks/use-farm-date";
import {
  buildCollections,
  groupByBuyer,
  matchesFilter,
  collectionTotals,
  validatePaymentAmount,
  validateSaleDetails,
  type CollectionRow,
  type SaleFilter,
} from "@/domain/collections";
import { DatePicker } from "@/components/ui/date-picker";
import { useMemo, useState } from "react";
import { BatchSelector } from "@/components/batch-selector";
import { Icon } from "@/components/ui/icon";
import { AppSelect, selectOptions } from "@/components/ui/select";
import { ConfirmDelete, Modal } from "@/features/shared/modal";
import { PageHeader } from "@/features/shared/page-header";
import { calculateBillableWeight, calculateSaleTotal } from "@/domain/calculations";
import { farmDate, formatCurrency, formatDate, formatWeight } from "@/presentation/formatters";
import { formNumber, formString } from "@/presentation/form-utils";
import type { Payment, PigSale, PiggyTrackData } from "@/domain/entities";
import type { PaymentInput, SaleInput } from "@/application/ports/piggy-track-repository";

interface SalesPageProps {
  initialBuyerId?: string;
  initialFilter?: SaleFilter;
  canEdit: boolean;
  data: PiggyTrackData;
  selectedBatchId: string;
  onBatchChange: (id: string) => void;
  saving: boolean;
  onSaveSale: (input: SaleInput, id?: string) => Promise<void>;
  onDeleteSale: (id: string) => Promise<void>;
  onSavePayment: (input: PaymentInput, id?: string) => Promise<void>;
  onDeletePayment: (id: string) => Promise<void>;
  onOpenBuyers: () => void;
}

export function SalesPage(props: SalesPageProps) {
  const {
    data,
    canEdit,
    selectedBatchId,
    onBatchChange,
    saving,
    onSaveSale,
    onDeleteSale,
    onSavePayment,
    onDeletePayment,
    onOpenBuyers,
  } = props;
  const today = useFarmDate();
  const [editingSale, setEditingSale] = useState<PigSale | "new" | null>(null);
  const [paymentId, setPaymentId] = useState("");
  const [deleting, setDeleting] = useState<{ name: string; remove: () => Promise<void> } | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState("");
  const [buyerId, setBuyerId] = useState(props.initialBuyerId);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SaleFilter>(props.initialFilter ?? "All");
  const [bySale, setBySale] = useState(false);
  const rows = useMemo(
    () => buildCollections(data, selectedBatchId, today),
    [data, selectedBatchId, today],
  );
  const payment = rows.find((row) => row.sale.id === paymentId);
  const shown = rows.filter(
    (row) =>
      matchesFilter(row, filter) &&
      (!buyerId || row.sale.buyerId === buyerId) &&
      row.buyer.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const totals = collectionTotals(shown);
  const scoped = filter !== "All" || buyerId || query.trim();
  function reset() {
    setBuyerId(undefined);
    setQuery("");
    setFilter("All");
  }
  function saleCard(row: CollectionRow) {
    const { sale, pig, buyer, balance, paid, history, state, timing, amount } = row;
    return (
      <article className="sale-entry" key={sale.id}>
        <div className="sale-heading">
          <div>
            <strong>
              {pig}
              {bySale && ` · ${buyer}`}
            </strong>
            <small>Sold {formatDate(sale.saleDate)}</small>
          </div>
          <div className="sale-states">
            <span className={state === "Paid" ? "tag settled" : "tag"}>{state}</span>
            {timing && (
              <span className={timing === "Overdue" ? "tag late" : "tag pending"}>{timing}</span>
            )}
          </div>
        </div>
        <dl className="sale-values">
          <div>
            <dt>Sale amount</dt>
            <dd>{formatCurrency(amount)}</dd>
          </div>
          <div>
            <dt>Paid</dt>
            <dd>{formatCurrency(paid)}</dd>
          </div>
          <div>
            <dt>Balance</dt>
            <dd>{formatCurrency(balance)}</dd>
          </div>
          <div>
            <dt>Due date</dt>
            <dd>{sale.paymentDueDate ? formatDate(sale.paymentDueDate) : "—"}</dd>
          </div>
        </dl>
        <details className="sale-history">
          <summary>
            <Icon name="chevron" />
            {formatWeight(calculateBillableWeight(sale))} billable · Payment history (
            {history.length})
          </summary>
          <p>
            {formatWeight(sale.actualWeight)} actual − {formatWeight(sale.weightDeduction)}{" "}
            deduction
          </p>
          <p>
            {formatWeight(calculateBillableWeight(sale))} × {formatCurrency(sale.pricePerKg)}/kg ={" "}
            {formatCurrency(amount)}
          </p>
          {sale.notes && <p>{sale.notes}</p>}
          {!history.length && <p>No payments recorded.</p>}
          {history.map((item) => (
            <div className="payment-item" key={item.id}>
              <span>
                <strong>{formatCurrency(item.amount)}</strong>
                <small>
                  {formatDate(item.paymentDate)} · {item.paymentMethod}
                </small>
                {item.notes}
              </span>
              {canEdit && (
                <Button
                  disabled={saving}
                  onClick={() =>
                    setDeleting({
                      name: `${formatCurrency(item.amount)} payment from ${buyer} for ${pig}`,
                      remove: () => onDeletePayment(item.id),
                    })
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </details>
        {canEdit && (
          <div className="sale-actions">
            <div className="row-actions">
              <Button onClick={() => setEditingSale(sale)}>Edit sale</Button>
              <Button
                className="delete-link"
                onClick={() =>
                  setDeleting({
                    name: `sale of ${pig} to ${buyer}`,
                    remove: () => onDeleteSale(sale.id),
                  })
                }
              >
                Delete
              </Button>
            </div>
            {balance > 0 && (
              <Button
                className="secondary-button"
                onClick={() => setPaymentId(sale.id)}
                aria-label={`Record payment for ${pig} · ${buyer}`}
              >
                <Icon name="wallet" />
                Record payment
              </Button>
            )}
          </div>
        )}
      </article>
    );
  }
  return (
    <>
      <PageHeader
        canEdit={canEdit}
        eyebrow="Collections"
        title="Sales & payments"
        description="Check balances and payments for this batch."
        actionLabel="Record sale"
        onAction={() => setEditingSale("new")}
      />
      <BatchSelector
        batches={data.batches}
        selectedBatchId={selectedBatchId}
        onChange={onBatchChange}
      />
      <div className="sales-tools">
        <label className="buyer-search">
          <Icon name="search" />
          <Input
            type="search"
            placeholder="Search buyers"
            aria-label="Search buyers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <AppSelect
          ariaLabel="Filter sales"
          value={filter}
          onValueChange={(value) => setFilter(value as SaleFilter)}
          options={[
            { value: "All", label: "All sales" },
            ...selectOptions([
              "Outstanding",
              "Overdue",
              "Paid",
              "Due today",
              "Upcoming",
              "No due date",
            ]),
          ]}
        />
        <div className="view-switch" role="group" aria-label="Group sales">
          <Button aria-pressed={!bySale} onClick={() => setBySale(false)}>
            By buyer
          </Button>
          <Button aria-pressed={bySale} onClick={() => setBySale(true)}>
            By sale
          </Button>
        </div>
      </div>
      <div className="scope-line">
        <span role="status">
          {scoped ? "Filtered totals" : "Batch totals"}
          {buyerId &&
            ` · ${rows.find((row) => row.sale.buyerId === buyerId)?.buyer ?? "Unknown buyer"}`}{" "}
          · {shown.length} sale{shown.length === 1 ? "" : "s"}
        </span>
        {scoped && (
          <Button className="text-button" onClick={reset}>
            Clear filters
          </Button>
        )}
      </div>
      <div className="expense-overview sales-overview">
        <div>
          <span>Still to collect</span>
          <strong>{formatCurrency(totals.balance)}</strong>
        </div>
        <div>
          <span>Collected</span>
          <strong>{formatCurrency(totals.paid)}</strong>
        </div>
        <div>
          <span>Sales</span>
          <strong>{formatCurrency(totals.amount)}</strong>
        </div>
      </div>
      <section className="sales-list" aria-label="Sales">
        {bySale
          ? shown.map(saleCard)
          : groupByBuyer(shown).map((group) => (
              <details
                key={group.id}
                className="buyer-group"
                open={buyerId === group.id || undefined}
              >
                <summary>
                  <span>
                    <strong>{group.name}</strong>
                    <small>
                      {group.openCount} open {group.openCount === 1 ? "sale" : "sales"}
                      {group.due && ` · Due ${formatDate(group.due)}`}
                    </small>
                  </span>
                  <span>
                    <strong>{formatCurrency(group.balance)}</strong>
                    <small
                      className={
                        group.timing === "Overdue"
                          ? "overdue"
                          : group.timing
                            ? "attention"
                            : "settled"
                      }
                    >
                      {group.timing ?? "Paid"}
                    </small>
                  </span>
                  <Icon name="chevron" />
                </summary>
                {group.sales.map(saleCard)}
              </details>
            ))}
        {!shown.length && (
          <div className="inline-empty compact">
            <Icon name="sales" />
            <h2>{rows.length ? "No matching sales" : "No sales in this batch"}</h2>
            <p>
              {rows.length
                ? "Try another buyer or clear the filters."
                : "Sales and payments will appear here."}
            </p>
          </div>
        )}
      </section>
      {canEdit && editingSale && (
        <SaleModal
          sale={editingSale}
          data={data}
          selectedBatchId={selectedBatchId}
          saving={saving}
          onClose={() => setEditingSale(null)}
          onSave={onSaveSale}
          onOpenBuyers={onOpenBuyers}
        />
      )}
      {canEdit && payment && (
        <PaymentModal
          row={payment}
          saving={saving}
          onClose={() => setPaymentId("")}
          onSave={onSavePayment}
        />
      )}
      {canEdit && deleting && (
        <ConfirmDelete
          itemName={deleting.name}
          saving={saving}
          error={deleteError}
          onCancel={() => {
            setDeleting(null);
            setDeleteError("");
          }}
          onConfirm={async () => {
            try {
              await deleting.remove();
              setDeleting(null);
              setDeleteError("");
            } catch (cause) {
              setDeleteError(cause instanceof Error ? cause.message : "Unable to delete record.");
            }
          }}
        />
      )}
    </>
  );
}

export function SaleModal({
  sale,
  data,
  selectedBatchId,
  saving,
  onClose,
  onSave,
  onOpenBuyers,
}: {
  sale: PigSale | "new";
  data: PiggyTrackData;
  selectedBatchId: string;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaleInput, id?: string) => Promise<void>;
  onOpenBuyers: () => void;
}) {
  const existing = sale === "new" ? null : sale;
  const [actual, setActual] = useState(existing?.actualWeight ?? 0);
  const [deduction, setDeduction] = useState(existing?.weightDeduction ?? 1);
  const [price, setPrice] = useState(existing?.pricePerKg ?? 190);
  const [error, setError] = useState<string | null>(null);
  const pigs = data.pigs.filter(
    (pig) =>
      pig.batchId === selectedBatchId && (pig.status === "Active" || pig.id === existing?.pigId),
  );
  const preview = { actualWeight: actual, weightDeduction: deduction, pricePerKg: price };
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const input = {
        batchId: selectedBatchId,
        pigId: formString(form, "pigId"),
        buyerId: formString(form, "buyerId"),
        actualWeight: formNumber(form, "actualWeight"),
        weightDeduction: formNumber(form, "weightDeduction"),
        pricePerKg: formNumber(form, "pricePerKg"),
        saleDate: formString(form, "saleDate"),
        paymentDueDate: formString(form, "paymentDueDate"),
        notes: formString(form, "notes"),
      };
      validateSaleDetails(input);
      await onSave(input, existing?.id);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save sale.");
    }
  }
  if (data.buyers.length === 0)
    return (
      <Modal title="Add a buyer first" onClose={onClose}>
        <div className="inline-empty compact">
          <Icon name="buyers" />
          <p>Every sale must belong to a buyer.</p>
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              onClose();
              onOpenBuyers();
            }}
          >
            Go to buyers
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal
      title={existing ? "Edit sale" : "Record pig sale"}
      busy={saving}
      description={
        pigs.length
          ? "Billable weight and total are calculated automatically."
          : "No active pigs are available for sale in this batch."
      }
      onClose={onClose}
    >
      <form className="record-form" onSubmit={submit}>
        {error && (
          <div role="alert" className="form-error" tabIndex={-1}>
            {error}
          </div>
        )}
        <div className="form-grid">
          <label>
            Pig
            <AppSelect
              ariaLabel="Pig"
              name="pigId"
              required
              defaultValue={existing?.pigId ?? pigs[0]?.id}
              options={pigs.map((pig) => ({ value: pig.id, label: pig.tagNumber }))}
            />
          </label>
          <label>
            Buyer
            <AppSelect
              ariaLabel="Buyer"
              name="buyerId"
              required
              defaultValue={existing?.buyerId ?? data.buyers[0]?.id}
              options={data.buyers.map((buyer) => ({ value: buyer.id, label: buyer.name }))}
            />
          </label>
        </div>
        <div className="form-grid three">
          <label>
            Actual weight (kg)
            <input
              name="actualWeight"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              required
              value={actual || ""}
              onChange={(event) => setActual(Number(event.target.value))}
            />
          </label>
          <label>
            Deduction (kg)
            <input
              name="weightDeduction"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.1"
              required
              value={deduction}
              onChange={(event) => setDeduction(Number(event.target.value))}
            />
          </label>
          <label>
            Price per kg (₱)
            <input
              name="pricePerKg"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              value={price}
              onChange={(event) => setPrice(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="sale-preview">
          <div>
            <span>Billable weight</span>
            <strong>{formatWeight(calculateBillableWeight(preview))}</strong>
          </div>
          <div>
            <span>Sale total</span>
            <strong>{formatCurrency(calculateSaleTotal(preview))}</strong>
          </div>
        </div>
        <div className="form-grid">
          <label>
            Sale date
            <DatePicker
              name="saleDate"
              ariaLabel="Sale date"
              required
              defaultValue={existing?.saleDate ?? farmDate()}
            />
          </label>
          <label>
            Payment due date
            <DatePicker
              name="paymentDueDate"
              ariaLabel="Payment due date"
              required
              defaultValue={existing?.paymentDueDate ?? farmDate()}
            />
          </label>
        </div>
        <label>
          Notes
          <textarea name="notes" rows={3} defaultValue={existing?.notes ?? ""} />
        </label>
        <div className="form-actions">
          <button className="secondary-button" disabled={saving} type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-button" disabled={saving || pigs.length === 0}>
            {saving ? "Saving…" : "Save sale"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function PaymentModal({
  row,
  saving,
  onClose,
  onSave,
}: {
  row: CollectionRow;
  saving: boolean;
  onClose: () => void;
  onSave: SalesPageProps["onSavePayment"];
}) {
  const { sale, balance: outstanding, buyer, pig } = row;
  const [amount, setAmount] = useState(String(outstanding));
  const [error, setError] = useState<string | null>(null);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      validatePaymentAmount(Number(amount), outstanding);
      await onSave({
        saleId: sale.id,
        amount: formNumber(form, "amount"),
        paymentDate: formString(form, "paymentDate"),
        paymentMethod: formString(form, "paymentMethod") as Payment["paymentMethod"],
        notes: formString(form, "notes"),
      });
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save payment.");
    }
  }
  return (
    <Modal
      title="Record payment"
      busy={saving}
      description={`${buyer} · ${pig} · Sold ${formatDate(sale.saleDate)}`}
      onClose={onClose}
    >
      <form className="record-form" onSubmit={submit}>
        {error && (
          <div role="alert" className="form-error" tabIndex={-1}>
            {error}
          </div>
        )}
        <div className="sale-preview" aria-live="polite">
          <div>
            <span>Current balance</span>
            <strong>{formatCurrency(outstanding)}</strong>
          </div>
          <div>
            <span>After payment</span>
            <strong>
              {Number(amount) >= 0 && Number(amount) <= outstanding
                ? formatCurrency(outstanding - Number(amount))
                : "Check amount"}
            </strong>
          </div>
        </div>
        <label>
          Amount received (₱)
          <Input
            name="amount"
            type="number"
            inputMode="decimal"
            min="0.01"
            max={outstanding}
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <div className="form-grid">
          <label>
            Payment date
            <DatePicker
              name="paymentDate"
              ariaLabel="Payment date"
              required
              defaultValue={farmDate()}
            />
          </label>
          <label>
            Method
            <AppSelect
              ariaLabel="Payment method"
              name="paymentMethod"
              defaultValue="Cash"
              options={selectOptions(["Cash", "Bank Transfer", "GCash", "Other"])}
            />
          </label>
        </div>
        <label>
          Notes
          <textarea name="notes" rows={3} />
        </label>
        <div className="form-actions">
          <button className="secondary-button" disabled={saving} type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primary-button" disabled={saving}>
            {saving ? "Saving…" : "Save payment"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
