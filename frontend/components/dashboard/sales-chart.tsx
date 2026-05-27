"use client"

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useMoney } from "@/lib/app-state"
import { formatCompact } from "@/lib/format"

const COLORS = ["var(--viz-1)", "var(--viz-2)"]

interface SalesChartProps {
  data: { label: string; values: number[] }[]
  /** One or two names, in the order of the values. */
  series: string[]
}

/** Columns per day or month. Every screen that uses it also shows the figures as text or in a table. */
export function SalesChart({ data, series }: SalesChartProps) {
  const money = useMoney()

  return (
    <div>
      {series.length > 1 && (
        <div className="mb-3 flex gap-4 text-sm text-muted-foreground">
          {series.map((name, index) => (
            <span key={name} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[index] }} />
              {name}
            </span>
          ))}
        </div>
      )}
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} barGap={2} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--border)" }} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={formatCompact} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "var(--muted)" }}
            content={({ active, payload }) => {
              const row = payload?.[0]?.payload as SalesChartProps["data"][number] | undefined
              if (!active || !row) return null
              return (
                <div className="rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                  <p className="mb-1 text-muted-foreground">{row.label}</p>
                  {series.map((name, index) => (
                    <p key={name} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[index] }} />
                      {name}
                      <span className="ml-auto pl-4 font-medium tabular-nums">{money(row.values[index])}</span>
                    </p>
                  ))}
                </div>
              )
            }}
          />
          {series.map((name, index) => (
            <Bar
              key={name}
              name={name}
              dataKey={(row: SalesChartProps["data"][number]) => row.values[index]}
              fill={COLORS[index]}
              maxBarSize={24}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
