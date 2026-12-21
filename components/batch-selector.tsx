import type { Batch } from "@/domain/entities";
import { formatDate } from "@/presentation/formatters";
import { AppSelect } from "@/components/ui/select";

interface BatchSelectorProps {
  batches: Batch[];
  selectedBatchId: string;
  onChange: (batchId: string) => void;
  children?: React.ReactNode;
}

export function BatchSelector({
  batches,
  selectedBatchId,
  onChange,
  children,
}: BatchSelectorProps) {
  const selected = batches.find((batch) => batch.id === selectedBatchId);
  if (!selected) return null;
  return (
    <div className="batch-selector">
      <div className="batch-select-wrap">
        <label htmlFor="batch-select">Viewing batch</label>
        <AppSelect
          id="batch-select"
          ariaLabel="Viewing batch"
          value={selectedBatchId}
          onValueChange={onChange}
          options={batches.map((b) => ({ value: b.id, label: b.name }))}
        />
      </div>
      <div className="batch-meta">
        <span className={`status-pill status-${selected.status.toLowerCase()}`}>
          {selected.status}
        </span>
        <span>Started {formatDate(selected.startDate)}</span>
        {selected.endDate && (
          <span className={selected.status === "Active" ? "attention" : ""}>
            {selected.status === "Active" ? "Review end date" : "Ended"}{" "}
            {formatDate(selected.endDate)}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
