import type { AccountStatusType } from "@mf-dashboard/db/types";
import { Badge } from "./badge";

interface AccountStatusBadgeProps {
  status: AccountStatusType;
}

export function AccountStatusBadge({ status }: AccountStatusBadgeProps) {
  switch (status) {
    case "ok":
      return <Badge variant="success">OK</Badge>;
    case "updating":
      return <Badge variant="warning">Updating</Badge>;
    case "error":
      return <Badge variant="destructive">Error</Badge>;
    case "suspended":
      return <Badge variant="secondary">Suspended</Badge>;
    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
}
