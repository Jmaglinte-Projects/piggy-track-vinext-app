"use client";

import { Dialog, DialogContent } from "@/components/ui/dialog";

export function Modal({
  onClose,
  ...props
}: React.ComponentProps<typeof DialogContent> & { onClose: () => void }) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !props.busy) onClose();
      }}
    >
      <DialogContent {...props} />
    </Dialog>
  );
}

interface ConfirmDeleteProps {
  error?: string;
  itemName: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  saving: boolean;
}

export function ConfirmDelete({
  itemName,
  onCancel,
  onConfirm,
  saving,
  error,
}: ConfirmDeleteProps) {
  return (
    <Modal
      busy={saving}
      title="Delete this record?"
      description="This action cannot be undone."
      onClose={onCancel}
    >
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <p className="confirm-copy">
        You are about to delete <strong>{itemName}</strong>.
      </p>
      <div className="form-actions">
        <button className="secondary-button" type="button" disabled={saving} onClick={onCancel}>
          Keep record
        </button>
        <button
          className="danger-button"
          type="button"
          disabled={saving}
          onClick={() => void onConfirm()}
        >
          {saving ? "Deleting…" : "Delete permanently"}
        </button>
      </div>
    </Modal>
  );
}
