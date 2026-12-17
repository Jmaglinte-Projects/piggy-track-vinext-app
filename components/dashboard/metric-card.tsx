import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { formatCurrency } from "@/presentation/formatters";

export function MetricCard({
  label,
  amount,
  hint,
  icon,
  onClick,
}: {
  label: string;
  amount: number;
  hint: string;
  icon: IconName;
  onClick: () => void;
}) {
  return (
    <Button className="metric-card" onClick={onClick}>
      <span>
        <Icon name={icon} />
        {label}
      </span>
      <strong>{formatCurrency(amount)}</strong>
      <small>
        {hint}
        <Icon name="arrow" />
      </small>
    </Button>
  );
}
