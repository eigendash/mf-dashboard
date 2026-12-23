import type { AccountStatusType } from "@mf-dashboard/db/types";
import { formatLastUpdated } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { displayName } from "../../lib/i18n-names";
import { AccountStatusBadge } from "../ui/account-status-badge";
import { AmountDisplay } from "../ui/amount-display";
import { Badge } from "../ui/badge";
import { Card, CardContent } from "../ui/card";

type AccountCardProps = {
  mfId: string;
  name: string;
  type: string;
  status: AccountStatusType;
  lastUpdated: string | null;
  totalAssets: number;
  groupId?: string;
};

export function AccountCard({
  mfId,
  name,
  type,
  status,
  lastUpdated,
  totalAssets,
  groupId,
}: AccountCardProps) {
  const basePath = groupId ? `/${groupId}/accounts` : "/accounts";
  const href = `${basePath}/${mfId}`;
  const isLinkable = mfId !== "unknown";

  return (
    <Card href={isLinkable ? href : undefined}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-4">
          <span className="font-semibold text-foreground">{displayName(name)}</span>
          <Badge variant="outline">{displayLabel(type)}</Badge>
        </div>

        <div className="mb-3">
          <AmountDisplay amount={totalAssets} size="2xl" weight="bold" />
        </div>

        <div className="flex items-center justify-between h-5">
          <div className="flex items-center gap-2">
            {type !== "手動" && <AccountStatusBadge status={status} />}
          </div>
          {formatLastUpdated(lastUpdated) && (
            <span className="text-sm text-muted-foreground">
              Updated {formatLastUpdated(lastUpdated)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
