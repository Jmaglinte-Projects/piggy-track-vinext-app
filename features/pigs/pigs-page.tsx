"use client";

import { useMemo, useState } from "react";
import { BatchSelector } from "@/components/batch-selector";
import { AppSelect, selectOptions } from "@/components/ui/select";
import { PageHeader } from "@/features/shared/page-header";
import { ConfirmDelete, Modal } from "@/features/shared/modal";
import { pigStatuses } from "@/domain/constants";
import { formNumber, formString } from "@/presentation/form-utils";
import { formatCurrency, formatWeight } from "@/presentation/formatters";
import type { Pig, PigStatus, PiggyTrackData } from "@/domain/entities";
import type { PigInput } from "@/application/ports/piggy-track-repository";

interface PigsPageProps {
  initialFilter?: PigStatus | "All";
  editPigId?: string;
  canEdit: boolean;
  data: PiggyTrackData;
  selectedBatchId: string;
  onBatchChange: (id: string) => void;
  saving: boolean;
  onSave: (input: PigInput, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function PigsPage({
  initialFilter = "All",
  editPigId,
  canEdit,
  data,
  selectedBatchId,
  onBatchChange,
  saving,
  onSave,
  onDelete,
}: PigsPageProps) {
  const [editing, setEditing] = useState<Pig | "new" | null>(
    () => data.pigs.find((p) => p.id === editPigId && p.batchId === selectedBatchId) ?? null,
  );
  const [deleting, setDeleting] = useState<Pig | null>(null);
  const [filter, setFilter] = useState<"All" | PigStatus>(initialFilter);
  const [formError, setFormError] = useState<string | null>(null);
  const pigs = useMemo(
    () =>
      data.pigs.filter(
        (pig) => pig.batchId === selectedBatchId && (filter === "All" || pig.status === filter),
      ),
    [data.pigs, filter, selectedBatchId],
  );

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const form = new FormData(event.currentTarget);
    try {
      await onSave(
        {
          batchId: formString(form, "batchId"),
          tagNumber: formString(form, "tagNumber"),
          purchasePrice: formNumber(form, "purchasePrice"),
          purchaseWeight: formNumber(form, "purchaseWeight"),
          currentWeight: formNumber(form, "currentWeight"),
          status: formString(form, "status") as PigStatus,
          notes: formString(form, "notes"),
        },
        editing === "new" ? undefined : editing?.id,
      );
      setEditing(null);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : "Unable to save pig.");
    }
  }

  return (
    <>
      <PageHeader
        canEdit={canEdit}
        eyebrow="Herd records"
        title="Pigs"
        description="Track each pig from purchase through sale."
        actionLabel="Add pig"
        onAction={() => setEditing("new")}
      />
      <BatchSelector
        batches={data.batches}
        selectedBatchId={selectedBatchId}
        onChange={onBatchChange}
      />
      {data.batches.find((batch) => batch.id === selectedBatchId)?.purchaseCostsReconciled ===
        false && (
        <div className="separation-note warning">
          Check all pig records, then review purchase costs in Expenses. Existing manual costs
          remain in totals until review; new pigs and purchase price edits enter totals when you
          confirm.
        </div>
      )}
      <div className="filter-bar" role="group" aria-label="Filter pigs by status">
        {["All", ...pigStatuses].map((status) => (
          <button
            aria-pressed={filter === status}
            className={filter === status ? "active" : ""}
            type="button"
            key={status}
            onClick={() => setFilter(status as "All" | PigStatus)}
          >
            {status}
            <span>
              {status === "All"
                ? data.pigs.filter((pig) => pig.batchId === selectedBatchId).length
                : data.pigs.filter(
                    (pig) => pig.batchId === selectedBatchId && pig.status === status,
                  ).length}
            </span>
          </button>
        ))}
      </div>
      <section className="table-panel">
        <div className="record-table pig-table">
          <div className="table-head">
            <span>Identifier</span>
            <span>Purchase</span>
            <span>Weight</span>
            <span>Status</span>
            {canEdit && <span>Actions</span>}
          </div>
          {pigs.map((pig) => (
            <div className="table-row" key={pig.id}>
              <div data-label="Identifier">
                <strong>{pig.tagNumber}</strong>
                {pig.notes && <small>{pig.notes}</small>}
              </div>
              <div data-label="Purchase">
                <strong>{formatCurrency(pig.purchasePrice)}</strong>
                <small>{formatWeight(pig.purchaseWeight)} at intake</small>
              </div>
              <div data-label="Weight">
                <strong>{formatWeight(pig.currentWeight)}</strong>
                <small>{pig.status === "Sold" ? "Last recorded weight" : "Current weight"}</small>
              </div>
              <div data-label="Status">
                <span className={`status-pill status-${pig.status.toLowerCase()}`}>
                  {pig.status}
                </span>
              </div>
              {canEdit && (
                <div className="row-actions" data-label="Actions">
                  <button type="button" onClick={() => setEditing(pig)}>
                    Edit
                  </button>
                  {data.expenses.some((expense) => expense.pigId === pig.id) ? (
                    <small>Use Removed to retain cost</small>
                  ) : (
                    <button type="button" className="delete-link" onClick={() => setDeleting(pig)}>
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        {pigs.length === 0 && (
          <div className="inline-empty compact">
            <h2>No pigs found</h2>
            <p>Add a pig or choose a different status filter.</p>
          </div>
        )}
      </section>
      {canEdit && editing && (
        <Modal
          busy={saving}
          title={editing === "new" ? "Add pig" : `Edit ${editing.tagNumber}`}
          description="Purchase price is included in this batch’s expenses automatically."
          onClose={() => setEditing(null)}
        >
          <form className="record-form" onSubmit={submit}>
            {formError && (
              <div role="alert" className="form-error">
                {formError}
              </div>
            )}
            <label>
              Batch
              <AppSelect
                ariaLabel="Batch"
                name="batchId"
                defaultValue={editing === "new" ? selectedBatchId : editing.batchId}
                required
                options={data.batches
                  .filter((batch) => batch.status !== "Archived")
                  .map((batch) => ({ value: batch.id, label: batch.name }))}
              />
            </label>
            <label>
              Tag number or identifier
              <input
                name="tagNumber"
                required
                maxLength={60}
                defaultValue={editing === "new" ? "" : editing.tagNumber}
                placeholder="e.g. TBK-07"
              />
            </label>
            <div className="form-grid">
              <label>
                Purchase price (₱)
                <input
                  name="purchasePrice"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  required
                  defaultValue={editing === "new" ? "" : editing.purchasePrice}
                />
              </label>
              <label>
                Purchase weight (kg)
                <input
                  name="purchaseWeight"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  required
                  defaultValue={editing === "new" ? "" : editing.purchaseWeight}
                />
              </label>
            </div>
            <div className="form-grid">
              <label>
                Current weight (kg)
                <input
                  data-initial-focus={
                    editing !== "new" && editPigId === editing?.id ? true : undefined
                  }
                  name="currentWeight"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  required
                  defaultValue={editing === "new" ? "" : editing.currentWeight}
                />
              </label>
              <label>
                Status
                <AppSelect
                  ariaLabel="Pig status"
                  name="status"
                  defaultValue={editing === "new" ? "Active" : editing.status}
                  options={selectOptions(pigStatuses)}
                />
              </label>
            </div>
            <label>
              Notes
              <textarea
                name="notes"
                rows={3}
                defaultValue={editing === "new" ? "" : editing.notes}
                placeholder="Optional health or identification notes"
              />
            </label>
            <div className="separation-note">
              Saving this pig records its purchase expense once. Editing the purchase price updates
              that expense. Costs remain when the pig is sold, dies, or is marked Removed. For
              batches awaiting review, purchase costs enter totals after confirmation in Expenses.
            </div>
            <div className="form-actions">
              <button
                className="secondary-button"
                disabled={saving}
                type="button"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button className="primary-button" disabled={saving}>
                {saving ? "Saving…" : "Save pig"}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {canEdit && deleting && (
        <ConfirmDelete
          itemName={deleting.tagNumber}
          saving={saving}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await onDelete(deleting.id);
              setDeleting(null);
            } catch {
              return;
            }
          }}
        />
      )}
    </>
  );
}
