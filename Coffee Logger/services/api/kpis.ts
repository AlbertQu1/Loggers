import { ApiResponse, KpiResponse } from '@/types'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api'

export async function getKpis(): Promise<KpiResponse> {
  const response = await fetch(`${API_BASE_URL}/kpis`, { cache: 'no-store' })
  const data: ApiResponse<KpiResponse> = await response.json()

  if (!data.success || !data.data) {
    throw new Error(data.error || 'Failed to fetch KPIs')
  }

  return data.data
}

export async function refreshKpis(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/kpis`, { method: 'POST' })
  const data: ApiResponse<unknown> = await response.json()

  if (!data.success) {
    throw new Error(data.error || 'Failed to refresh KPIs')
  }
}
