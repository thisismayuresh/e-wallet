import { Badge } from '@/components/ui/Badge';
import type { TransactionStatus } from '@/types/api';

export function TransactionStatusBadge({
  status,
}: {
  status: TransactionStatus;
}) {
  if (status === 'FLAGGED') {
    return <Badge tone="danger">Flagged</Badge>;
  }

  return <Badge tone="success">Completed</Badge>;
}
