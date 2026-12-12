import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/common/EmptyState"
import { BarChart3 } from "lucide-react"

const NEUTRAL_PALETTE = ["#171717", "#525252", "#737373", "#A3A3A3", "#D4D4D4"]

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null

  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-medium text-neutral-900">{label}</p>
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-neutral-600">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-neutral-900 tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ChartCard({
  title,
  description,
  period,
  data = [],
  emptyMessage = "No recorded activity data for this period.",
  children,
}) {
  const hasData = Array.isArray(data) && data.length > 0

  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription className="mt-0.5">{description}</CardDescription>}
        </div>
        {period && (
          <span className="self-start rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-medium text-neutral-600 whitespace-nowrap">
            {period}
          </span>
        )}
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="h-56 w-full sm:h-64">{children}</div>
        ) : (
          <EmptyState
            icon={BarChart3}
            title="Insufficient chart data"
            description={emptyMessage}
            className="py-10"
          />
        )}
      </CardContent>
    </Card>
  )
}

export function NeutralBarChart({ data, xKey = "label", series = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={{ stroke: "#E5E5E5" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<ChartTooltip />} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />}
        {series.map((s, idx) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={NEUTRAL_PALETTE[idx % NEUTRAL_PALETTE.length]}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

export function NeutralLineChart({ data, xKey = "label", series = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={{ stroke: "#E5E5E5" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<ChartTooltip />} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />}
        {series.map((s, idx) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={NEUTRAL_PALETTE[idx % NEUTRAL_PALETTE.length]}
            strokeWidth={2}
            dot={{ r: 3, fill: NEUTRAL_PALETTE[idx % NEUTRAL_PALETTE.length] }}
            activeDot={{ r: 5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  )
}

export function NeutralAreaChart({ data, xKey = "label", series = [] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5E5" />
        <XAxis
          dataKey={xKey}
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={{ stroke: "#E5E5E5" }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "#737373" }}
          axisLine={false}
          tickLine={false}
          allowDecimals={false}
        />
        <Tooltip content={<ChartTooltip />} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />}
        {series.map((s, idx) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={NEUTRAL_PALETTE[idx % NEUTRAL_PALETTE.length]}
            fill={NEUTRAL_PALETTE[idx % NEUTRAL_PALETTE.length]}
            fillOpacity={idx === 0 ? 0.12 : 0.06}
            strokeWidth={2}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
