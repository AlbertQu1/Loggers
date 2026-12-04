'use client'

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { KpiMonth, KpiPayload, KpiResponse } from '@/types'
import { getKpis, refreshKpis } from '@/services/api/kpis'
import { showToast } from '@/components/common/toast-notifications'

const POLL_MS = 5000
const MONTHS_SHOWN = 6

function money(value: number) {
  return `$${Math.round(value).toLocaleString('en-US')}`
}

// Snapshot dates are plain 'YYYY-MM-DD'; parse as local so they don't shift a day.
function parseDay(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function shortDate(value: string | null) {
  if (!value) return '—'
  return parseDay(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function timeAgo(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

type ChartMonth = KpiMonth & { missing: boolean }

// Last N calendar months ending at the latest month with data. A month with no
// records is shown as "no data", not as 0 cups: e.g. Sep 2026 was ground coffee,
// which wasn't logged per day, so there was consumption we just can't date.
function lastMonths(mensual: KpiMonth[], count: number): ChartMonth[] {
  if (mensual.length === 0) return []
  const byPeriod = new Map(mensual.map((m) => [m.month_period, m]))
  const [y, m] = mensual[mensual.length - 1].month_period.split('-').map(Number)
  const result: ChartMonth[] = []
  for (let i = count - 1; i >= 0; i--) {
    const date = new Date(y, m - 1 - i, 1)
    const period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const found = byPeriod.get(period)
    result.push(
      found ? { ...found, missing: false } : {
        missing: true,
        month_period: period,
        total_cups: 0,
        active_days: 0,
        cups_per_day: 0,
        on_vacation: false,
        had_visitors: false,
      }
    )
  }
  return result
}

function monthLabel(period: string, style: 'short' | 'long' = 'short') {
  const [y, m] = period.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-US',
    style === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' })
}

function CurrentBagCard({ bag }: { bag: NonNullable<KpiPayload['bolsa_actual']> }) {
  const remainingPct = bag.weight_grams > 0 ? (bag.remaining_grams / bag.weight_grams) * 100 : 0
  return (
    <section className="rounded-2xl border p-5 space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Current bag</p>
        <h2 className="text-xl font-bold mt-1">{bag.coffee_name}</h2>
        <p className="text-sm text-muted-foreground">
          {bag.roaster} · opened {shortDate(bag.opened_date)}
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-bold tabular-nums">{Math.round(bag.remaining_grams)} g</span>
          <span className="text-sm text-muted-foreground tabular-nums">left of {bag.weight_grams} g</span>
        </div>
        <div
          className="h-2 rounded-full bg-secondary overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(remainingPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Coffee left in the bag"
        >
          <div className="h-full rounded-full bg-foreground" style={{ width: `${remainingPct}%` }} />
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {Math.round(bag.cups_so_far)} cups so far
          {bag.predicted_total_cups != null && ` · ~${Math.round(bag.predicted_total_cups)} expected`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-secondary p-3">
          <p className="text-xs text-muted-foreground">By your pace</p>
          <p className="text-lg font-semibold tabular-nums">{shortDate(bag.rate_close_date)}</p>
          {bag.rate_remaining_days != null && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {Math.round(bag.rate_remaining_days)} days left
            </p>
          )}
        </div>
        <div className="rounded-xl bg-secondary p-3">
          <p className="text-xs text-muted-foreground">By model</p>
          <p className="text-lg font-semibold tabular-nums">{shortDate(bag.model_close_date)}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {bag.model_remaining_days != null
              ? `${Math.round(bag.model_remaining_days)} days left`
              : 'no data yet'}
          </p>
        </div>
      </div>
    </section>
  )
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold tabular-nums mt-1">{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>}
    </div>
  )
}

function MonthlyChart({ months }: { months: ChartMonth[] }) {
  const [selected, setSelected] = useState(months.length - 1)
  const max = Math.max(...months.map((m) => m.total_cups), 1)
  const current = months[selected]

  return (
    <section className="rounded-2xl border p-5 space-y-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Cups per month</p>
        <p className="text-sm text-muted-foreground">Last {months.length} months · tap a bar</p>
      </div>

      <div className="flex items-end gap-2 h-36" role="list">
        {months.map((m, i) => {
          const height = (m.total_cups / max) * 100
          const isSelected = i === selected
          return (
            <button
              key={m.month_period}
              type="button"
              role="listitem"
              onClick={() => setSelected(i)}
              onMouseEnter={() => setSelected(i)}
              aria-label={`${monthLabel(m.month_period, 'long')}: ${m.missing ? 'no data' : `${m.total_cups} cups`}`}
              className="flex-1 h-full flex flex-col justify-end items-center gap-1"
            >
              <span className="text-xs tabular-nums text-muted-foreground">
                {m.missing ? '—' : m.total_cups}
              </span>
              {m.missing ? (
                <div
                  className={`w-full max-w-10 h-3 rounded-t-[4px] border border-dashed ${
                    isSelected ? 'border-foreground' : 'border-muted-foreground/60'
                  }`}
                />
              ) : (
              <div
                className={`w-full max-w-10 rounded-t-[4px] transition-opacity ${
                  isSelected ? 'bg-foreground' : 'bg-foreground/35'
                }`}
                style={{ height: `${Math.max(height, m.total_cups > 0 ? 2 : 0)}%` }}
              />
              )}
            </button>
          )
        })}
      </div>

      <div className="flex gap-2 border-t pt-2">
        {months.map((m) => (
          <div key={m.month_period} className="flex-1 text-center">
            <p className="text-xs text-muted-foreground">{monthLabel(m.month_period)}</p>
            <p className="text-xs h-4" aria-hidden>
              {m.on_vacation ? '🧳' : ''}
              {m.had_visitors ? '👥' : ''}
            </p>
          </div>
        ))}
      </div>

      {current && (
        <p className="text-sm tabular-nums">
          <span className="font-semibold">{monthLabel(current.month_period, 'long')}:</span>{' '}
          {current.missing ? 'no cups logged by day this month' : `${current.total_cups} cups`}
          {current.active_days > 0 &&
            ` · ${current.cups_per_day.toFixed(2)}/day over ${current.active_days} days at home`}
          {current.on_vacation && ' · 🧳 vacation'}
          {current.had_visitors && ' · 👥 visitors'}
        </p>
      )}
    </section>
  )
}

function TrendLine({ trend }: { trend: KpiPayload['tendencia'] }) {
  if (!trend.trend_direction) return null
  const Icon =
    trend.trend_direction === 'increasing' ? TrendingUp : trend.trend_direction === 'decreasing' ? TrendingDown : Minus
  const text = {
    increasing: 'trending up',
    decreasing: 'trending down',
    stable: 'holding steady',
  }[trend.trend_direction]
  return (
    <section className="rounded-2xl border p-4 flex items-start gap-3">
      <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden />
      <p className="text-sm">
        Your consumption is <span className="font-semibold">{text}</span>
        {trend.slope != null && (
          <span className="text-muted-foreground tabular-nums">
            {' '}
            ({trend.slope > 0 ? '+' : '−'}
            {Math.abs(trend.slope).toFixed(2)} cups/day each month)
          </span>
        )}
        .
      </p>
    </section>
  )
}

function pctChange(current: number, base?: number) {
  if (base == null || base === 0) return null
  return ((current - base) / base) * 100
}

function MonthComparison({ mensual }: { mensual: KpiMonth[] }) {
  if (mensual.length === 0) return null
  const current = mensual[mensual.length - 1]
  const [y, m] = current.month_period.split('-').map(Number)
  const prevKey = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
  const lastYearKey = `${y - 1}-${String(m).padStart(2, '0')}`
  const byPeriod = new Map(mensual.map((x) => [x.month_period, x]))
  const rows = [
    { label: 'vs last month', base: byPeriod.get(prevKey) },
    { label: 'vs same month last year', base: byPeriod.get(lastYearKey) },
  ]
  return (
    <section className="rounded-2xl border p-4 space-y-1 text-sm">
      <p className="text-muted-foreground tabular-nums">
        This month: <span className="font-semibold text-foreground">{current.cups_per_day.toFixed(2)}</span> cups/day
        ({current.active_days} days at home)
      </p>
      {rows.map(({ label, base }) => {
        const pct = pctChange(current.cups_per_day, base?.cups_per_day)
        return (
          <p key={label} className="tabular-nums">
            {label}:{' '}
            {pct == null ? (
              <span className="text-muted-foreground">no data</span>
            ) : (
              <span className="font-semibold">{`${pct > 0 ? '+' : ''}${pct.toFixed(0)}%`}</span>
            )}
            {base && <span className="text-muted-foreground"> ({base.cups_per_day.toFixed(2)})</span>}
          </p>
        )
      })}
    </section>
  )
}

export function KpisDashboard() {
  const [kpis, setKpis] = useState<KpiResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      setKpis(await getKpis())
    } catch (error) {
      showToast('Unable to load KPIs. Please try again.', 'error')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // While the exporter runs, poll until the new snapshot lands.
  useEffect(() => {
    if (!kpis?.refreshing) return
    const id = setInterval(load, POLL_MS)
    return () => clearInterval(id)
  }, [kpis?.refreshing, load])

  const handleRefresh = async () => {
    try {
      await refreshKpis()
      setKpis((prev) => (prev ? { ...prev, refreshing: true, refreshError: null } : prev))
    } catch (error) {
      showToast('Unable to start the recalculation.', 'error')
    }
  }

  if (isLoading) {
    return <p className="text-muted-foreground">Loading KPIs…</p>
  }

  const payload = kpis?.payload
  const refreshing = kpis?.refreshing ?? false

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {refreshing
            ? 'Recalculating… (~30 s)'
            : kpis?.generatedAt
              ? `Updated ${timeAgo(kpis.generatedAt)}`
              : 'No KPIs yet'}
        </p>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-xl bg-secondary px-3 py-2 text-sm font-semibold disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden />
          Recalculate
        </button>
      </div>

      {kpis?.refreshError && !refreshing && (
        <p className="text-sm text-red-600 dark:text-red-400">
          Last recalculation failed. Showing the previous numbers.
        </p>
      )}

      {!payload ? (
        <p className="text-muted-foreground">
          The first calculation is running. This takes about 30 seconds.
        </p>
      ) : (
        <>
          {payload.bolsa_actual ? (
            <CurrentBagCard bag={payload.bolsa_actual} />
          ) : (
            <section className="rounded-2xl border p-5">
              <p className="font-semibold">No bag open</p>
              <p className="text-sm text-muted-foreground">Time to buy coffee.</p>
            </section>
          )}

          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Total cups" value={Math.round(payload.resumen.total_cups).toLocaleString('en-US')} />
            <StatTile label="Cost per cup" value={`$${payload.resumen.avg_cost_per_cup.toFixed(2)}`} hint="MXN, all-time" />
            <StatTile
              label="Net savings"
              value={money(payload.dinero.net_savings_total)}
              hint={`${money(payload.dinero.monthly_savings)}/month vs. cafés`}
            />
            <StatTile
              label="Profit after ROI"
              value={money(payload.dinero.profit_after_roi)}
              hint={payload.dinero.profit_after_roi > 0 ? 'Machine paid off ✓' : `Machine: ${money(payload.dinero.machine_cost)}`}
            />
          </div>

          <MonthlyChart months={lastMonths(payload.mensual, MONTHS_SHOWN)} />
          <TrendLine trend={payload.tendencia} />
          <MonthComparison mensual={payload.mensual} />
        </>
      )}
    </div>
  )
}
