import { cn, formatCurrency } from "@/lib/utils";
import type { CurrencyCode } from "@/types";

/** A drawn receipt, so the photo step shows what there is to snap. */
export function ReceiptArt({
  currency,
  title,
  items,
  total,
  scanning,
}: {
  currency: CurrencyCode;
  title: string;
  items: readonly { name: string; price: number }[];
  total: string;
  scanning: boolean;
}) {
  const sum = items.reduce((all, item) => all + item.price, 0);

  return (
    // Paper stays white in dark mode too: it is a picture of a receipt.
    <div
      className={cn(
        "relative w-32 shrink-0 -rotate-3 overflow-hidden rounded-[3px] bg-white p-2 font-mono text-[0.6rem] leading-4 text-neutral-800 shadow-lg animate-in",
        scanning && "ring-4 ring-primary/60",
      )}
    >
      <p className="truncate text-center font-bold uppercase">{title}</p>
      <div className="my-1 border-t border-dashed border-neutral-400" />
      {items.map((item) => (
        <p key={item.name} className="flex justify-between gap-1">
          <span className="truncate">{item.name}</span>
          <span>{item.price.toLocaleString("en-US")}</span>
        </p>
      ))}
      <div className="my-1 border-t border-dashed border-neutral-400" />
      <p className="text-center font-bold">
        {total} {formatCurrency(sum, currency)}
      </p>
      {scanning && (
        <span className="scan-line absolute inset-x-0 h-0.5 bg-primary shadow-[0_0_12px_2px_var(--primary)]" />
      )}
    </div>
  );
}
