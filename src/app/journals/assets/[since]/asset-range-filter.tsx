import { SinceFilterForm } from "../../components/since-filter-form";
import type { CreatedAtLocal } from "../../journal.types";
import { parseSinceRange } from "../../lib/parse-since-range.lib";

export function filterAssetRange(formData: FormData, currentSince: string) {
  const from = formData.get("from");
  const to = formData.get("to");

  if (typeof from !== "string" || typeof to !== "string") return currentSince;
  const since = parseSinceRange(`${from}to${to}`);
  return since.isRight() ? since.unsafeCoerce().since : currentSince;
}

export function AssetRangeFilter({ from, to, action }: {
  from: CreatedAtLocal;
  to: CreatedAtLocal;
  action: (formData: FormData) => void | Promise<void>;
}) {
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold text-foreground">Date range</h2>
      <SinceFilterForm from={from} to={to} action={action} />
    </div>
  );
}
