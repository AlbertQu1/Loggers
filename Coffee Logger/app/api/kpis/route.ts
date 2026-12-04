import { NextResponse } from 'next/server'
import { spawn } from 'child_process'
import pool from '@/lib/db'

// KPIs come from coffee-consumption-analytics (source/export_kpis.py), the same
// pipeline as the VS Code report. The app never recalculates them: it reads the
// latest snapshot and, when it is stale, runs the exporter in the background.
const PYTHON = process.env.KPI_EXPORT_PYTHON || '/home/albertqu/miniconda3/envs/cafe/bin/python'
const PROJECT_DIR =
  process.env.KPI_EXPORT_DIR || '/home/albertqu/proyectos/coffee-consumption-analytics'
const MAX_AGE_MS = 24 * 60 * 60 * 1000
const TIMEOUT_MS = 5 * 60 * 1000

const state = globalThis as unknown as {
  kpiRefresh?: { running: boolean; lastError: string | null }
}
state.kpiRefresh ??= { running: false, lastError: null }
const refresh = state.kpiRefresh

function startRefresh() {
  if (refresh.running) return
  refresh.running = true
  refresh.lastError = null

  // Clean env so the exporter reads its own .env, not the app's variables.
  const child = spawn(PYTHON, ['source/export_kpis.py'], {
    cwd: PROJECT_DIR,
    env: {
      PATH: process.env.PATH ?? '/usr/bin:/bin',
      HOME: process.env.HOME ?? '/home/albertqu',
    } as unknown as NodeJS.ProcessEnv,
    timeout: TIMEOUT_MS,
  })
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk.toString()).slice(-2000)
  })
  child.on('error', (error) => {
    refresh.running = false
    refresh.lastError = error.message
    console.error('[kpis:refresh]', error)
  })
  child.on('close', (code) => {
    refresh.running = false
    if (code !== 0) {
      refresh.lastError = `Exporter exited with code ${code}`
      console.error('[kpis:refresh]', refresh.lastError, stderr)
    }
  })
}

async function latestSnapshot() {
  const { rows } = await pool.query(`
    SELECT ks.generated_at, ks.payload,
           (SELECT MAX(prepared_timestamp) FROM coffee_preparations) AS last_cup_at
    FROM kpi_snapshots ks
    ORDER BY ks.id DESC
    LIMIT 1
  `)
  return rows[0] ?? null
}

export async function GET() {
  try {
    const row = await latestSnapshot()

    const generatedAt = row ? new Date(row.generated_at) : null
    const lastCupAt = row?.last_cup_at ? new Date(row.last_cup_at) : null
    const stale =
      !generatedAt ||
      Date.now() - generatedAt.getTime() > MAX_AGE_MS ||
      (lastCupAt !== null && lastCupAt > generatedAt)
    if (stale && !refresh.lastError) startRefresh()

    return NextResponse.json({
      success: true,
      data: {
        generatedAt: generatedAt?.toISOString() ?? null,
        payload: row?.payload ?? null,
        refreshing: refresh.running,
        refreshError: refresh.lastError,
      },
    })
  } catch (error) {
    console.error('[kpis:GET]', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch KPIs' }, { status: 500 })
  }
}

// Manual "recalculate" button.
export async function POST() {
  refresh.lastError = null
  startRefresh()
  return NextResponse.json({ success: true, data: { refreshing: refresh.running } })
}
