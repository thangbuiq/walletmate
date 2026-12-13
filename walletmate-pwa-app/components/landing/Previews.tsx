/**
 * A glance at the dashboard: short, static pictures of what is in the app.
 * Amounts are masked on purpose, and nothing here is clickable.
 */

const AMOUNT = "xxx.xxx.xxx";

const CATEGORIES = [
  { name: "Bills", share: 60, color: "var(--chart-1)" },
  { name: "Food", share: 25, color: "var(--chart-2)" },
  { name: "Fun", share: 15, color: "var(--chart-3)" },
];

// The donut as one gradient: each slice starts where the last one ended.
const DONUT = `conic-gradient(${CATEGORIES.map((item, index) => {
  const start = CATEGORIES.slice(0, index).reduce((a, b) => a + b.share, 0);
  return `${item.color} ${start}% ${start + item.share}%`;
}).join(",")})`;

function Preview({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <p
        role="heading"
        aria-level={2}
        className="mb-2 font-mono text-[0.7rem] uppercase tracking-[0.15em] text-primary"
      >
        {title}
      </p>
      <div className="rounded-[4px] border border-border bg-card p-3">
        {children}
      </div>
    </section>
  );
}

export function Previews() {
  return (
    <div className="space-y-4 text-left">
      <Preview title="Money at a glance">
        <div className="grid grid-cols-3 divide-x divide-border">
          {["Today", "This month", "Saved"].map((label) => (
            <div key={label} className="px-2 first:pl-0 last:pr-0">
              <p className="font-sans text-xs text-muted">{label}</p>
              <p className="display-number mt-1 font-mono text-[0.8rem] text-foreground">
                {AMOUNT}
              </p>
            </div>
          ))}
        </div>
      </Preview>

      <Preview title="Where it goes">
        <div className="flex items-center gap-4">
          <div
            aria-hidden="true"
            className="relative h-20 w-20 shrink-0 rounded-full"
            style={{ background: DONUT }}
          >
            <span className="absolute inset-3 rounded-full bg-card" />
          </div>
          <ul className="min-w-0 flex-1 space-y-1">
            {CATEGORIES.map((item) => (
              <li key={item.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="flex-1 font-sans text-sm text-foreground">
                  {item.name}
                </span>
                <span className="font-mono text-xs text-muted">{AMOUNT}</span>
              </li>
            ))}
          </ul>
        </div>
      </Preview>

      <Preview title="Stay on pace">
        <svg
          viewBox="0 0 160 40"
          preserveAspectRatio="none"
          className="h-14 w-full fill-none"
          role="img"
          aria-label="This month compared with last month"
        >
          <polyline
            points="0,36 40,27 80,21 120,13 160,4"
            vectorEffect="non-scaling-stroke"
            className="stroke-muted"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <polyline
            points="0,37 40,32 80,28 120,24 160,19"
            vectorEffect="non-scaling-stroke"
            className="stroke-primary"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Preview>
    </div>
  );
}
