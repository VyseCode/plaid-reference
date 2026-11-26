import { CATEGORY_COLORS } from "@/data/generator.mjs";
import { compactMoney } from "@/lib/finance";

export function DonutChart({
  data,
}: {
  data: Array<{ category: string; totalCents: number }>;
}) {
  const total = data.reduce((sum, row) => sum + row.totalCents, 0);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-8">
      <svg viewBox="0 0 160 160" className="h-40 w-40 shrink-0" role="img" aria-label="Spending by category donut chart">
        <circle cx="80" cy="80" r={radius} fill="none" stroke="#edf1ec" strokeWidth="18" />
        {total > 0 &&
          data.map((row) => {
            const fraction = row.totalCents / total;
            const length = fraction * circumference;
            const dash = `${Math.max(0, length - 1.5)} ${circumference - Math.max(0, length - 1.5)}`;
            const element = (
              <circle
                key={row.category}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={CATEGORY_COLORS[row.category] ?? "#8b928d"}
                strokeWidth="18"
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                transform="rotate(-90 80 80)"
              />
            );
            offset += length;
            return element;
          })}
        <text x="80" y="74" textAnchor="middle" className="num" fontSize="19" fontWeight="600" fill="#14201c">
          {compactMoney(total)}
        </text>
        <text x="80" y="94" textAnchor="middle" fontSize="10" fill="#62706a">
          total spent
        </text>
      </svg>
      <ul className="min-w-[10rem] flex-1 space-y-2">
        {data.length === 0 && <li className="muted text-sm">No posted spending yet.</li>}
        {data.map((row) => (
          <li key={row.category} className="flex items-center justify-between gap-4 text-sm">
            <span className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-sm"
                style={{ background: CATEGORY_COLORS[row.category] ?? "#8b928d" }}
              />
              {row.category}
            </span>
            <span className="num font-medium">{compactMoney(row.totalCents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function TrendChart({
  data,
}: {
  data: Array<{ month: string; inCents: number; outCents: number }>;
}) {
  const width = 620;
  const height = 200;
  const padding = 28;
  const max = Math.max(1, ...data.flatMap((row) => [row.inCents, row.outCents]));
  const groupWidth = data.length ? (width - padding * 2) / data.length : 0;
  const barWidth = Math.max(6, Math.min(18, groupWidth / 3));

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-52 w-full"
        role="img"
        aria-label="Six month income and spending trend chart"
      >
        {[0, 0.5, 1].map((fraction) => {
          const y = padding + (height - padding * 2) * fraction;
          return (
            <line key={fraction} x1={padding} x2={width - padding} y1={y} y2={y} stroke="#e7ece6" />
          );
        })}
        {data.map((row, index) => {
          const baseX = padding + index * groupWidth + groupWidth / 2;
          const inHeight = ((height - padding * 2) * row.inCents) / max;
          const outHeight = ((height - padding * 2) * row.outCents) / max;
          const baseline = height - padding;
          return (
            <g key={row.month}>
              <rect
                x={baseX - barWidth - 2}
                y={baseline - inHeight}
                width={barWidth}
                height={inHeight}
                rx="3"
                fill="#3f7d63"
              >
                <title>{`${row.month} money in: ${compactMoney(row.inCents)}`}</title>
              </rect>
              <rect
                x={baseX + 2}
                y={baseline - outHeight}
                width={barWidth}
                height={outHeight}
                rx="3"
                fill="#c2703a"
              >
                <title>{`${row.month} money out: ${compactMoney(row.outCents)}`}</title>
              </rect>
              <text x={baseX} y={height - 8} textAnchor="middle" fontSize="10" fill="#62706a">
                {row.month.slice(2)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="muted mt-1 flex gap-5 text-xs">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#3f7d63]" /> Money in</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#c2703a]" /> Money out</span>
      </div>
    </div>
  );
}

export function MerchantBars({
  data,
}: {
  data: Array<{ merchant: string; totalCents: number; count?: number }>;
}) {
  const max = Math.max(1, ...data.map((row) => row.totalCents));
  return (
    <ol className="space-y-3">
      {data.length === 0 && <li className="muted text-sm">No merchant activity in this window.</li>}
      {data.map((row, index) => (
        <li key={row.merchant} className="flex items-center gap-3">
          <span className="num w-5 text-xs muted">{index + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-medium">{row.merchant}</span>
              <span className="num shrink-0">{compactMoney(row.totalCents)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#edf1ec]">
              <div
                className="h-full rounded-full bg-[#52796a]"
                style={{ width: `${(row.totalCents / max) * 100}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
