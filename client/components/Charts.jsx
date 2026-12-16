import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';

function GlassTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-val">{formatter ? formatter(val) : val}</div>
      <div className="chart-tooltip-label">{label}</div>
    </div>
  );
}

export function SalesBarChart({ data, x = 'label', y = 'sales', height = 240 }) {
  const fmtY = v => (v >= 1000 ? `₹${Math.round(v / 100) / 10}k` : `₹${v}`);
  const fmtTip = v => '₹' + Number(v || 0).toLocaleString('en-IN');

  if (!data?.length) {
    return <div className="chart-empty">No sales activity recorded for this period yet.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 14, right: 8, left: -8, bottom: 0 }} barCategoryGap="24%">
        <defs>
          <linearGradient id="paytmBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00B9F1" />
            <stop offset="55%" stopColor="#0073E6" />
            <stop offset="100%" stopColor="#172B75" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="rgba(162, 194, 228, 0.45)" />
        <XAxis
          dataKey={x}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#516787', fontSize: 12, fontWeight: 500 }}
          dy={6}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tickFormatter={fmtY}
          tick={{ fill: '#647C9D', fontSize: 11.5 }}
          width={52}
        />
        <Tooltip
          cursor={{ fill: 'rgba(0, 185, 241, 0.08)', radius: 8 }}
          content={<GlassTooltip formatter={fmtTip} />}
        />
        <Bar
          dataKey={y}
          fill="url(#paytmBarGrad)"
          radius={[8, 8, 3, 3]}
          maxBarSize={36}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function WeekdayBarChart({ data, x = 'day', y = 'count', height = 240 }) {
  if (!data?.length) {
    return <div className="chart-empty">No weekday breakdown available yet.</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 14, right: 8, left: -16, bottom: 0 }} barCategoryGap="26%">
        <defs>
          <linearGradient id="weekdayBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00B9F1" />
            <stop offset="100%" stopColor="#002E6E" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="rgba(162, 194, 228, 0.45)" />
        <XAxis
          dataKey={x}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#516787', fontSize: 12, fontWeight: 500 }}
          dy={6}
        />
        <YAxis
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#647C9D', fontSize: 11.5 }}
          width={40}
        />
        <Tooltip
          cursor={{ fill: 'rgba(0, 185, 241, 0.08)', radius: 8 }}
          content={<GlassTooltip formatter={v => `${v} successful`} />}
        />
        <Bar
          dataKey={y}
          fill="url(#weekdayBarGrad)"
          radius={[8, 8, 3, 3]}
          maxBarSize={36}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function HealthRing({ score }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="health-ring-wrap" aria-label={`Business health score ${clamped} out of 100`}>
      <svg className="health-ring-svg" viewBox="0 0 116 116">
        <defs>
          <linearGradient id="healthRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#00B9F1" />
            <stop offset="55%" stopColor="#0062D1" />
            <stop offset="100%" stopColor="#002E6E" />
          </linearGradient>
        </defs>
        <circle
          cx="58"
          cy="58"
          r={radius}
          fill="none"
          stroke="rgba(0, 46, 110, 0.09)"
          strokeWidth="11"
        />
        <circle
          cx="58"
          cy="58"
          r={radius}
          fill="none"
          stroke="url(#healthRingGrad)"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 58 58)"
          className="health-ring-progress"
        />
      </svg>
      <div className="health-ring-center">
        <span className="health-ring-num">{clamped}</span>
        <span className="health-ring-denom">/100</span>
      </div>
    </div>
  );
}

export function SparkWave({ tone = 'blue' }) {
  const palette = {
    blue: { stroke: '#0095E8', fill: 'rgba(0, 185, 241, 0.16)' },
    green: { stroke: '#16A36A', fill: 'rgba(22, 163, 106, 0.16)' },
    crimson: { stroke: '#EC184A', fill: 'rgba(236, 24, 74, 0.14)' },
    amber: { stroke: '#E9A23B', fill: 'rgba(233, 162, 59, 0.16)' },
  }[tone] || { stroke: '#0095E8', fill: 'rgba(0, 185, 241, 0.16)' };

  return (
    <svg className="kpi-spark" viewBox="0 0 110 38" fill="none" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M2 31C16 30 22 20 35 22C47 24 54 14 68 16C80 18 89 7 108 4V37H2V31Z"
        fill={palette.fill}
      />
      <path
        d="M2 31C16 30 22 20 35 22C47 24 54 14 68 16C80 18 89 7 108 4"
        stroke={palette.stroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
