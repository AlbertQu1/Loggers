// API Response Types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

// Health Status
export interface HealthStatus {
  status: 'connected' | 'offline'
  timestamp: string
}

// Coffee Bag Types
export interface CoffeeBag {
  id: string
  name: string
  roaster: string
  city: string
  country: string
  origin?: string
  purchaseDate: string
  weight: number // grams
  price: number
  gift: boolean
  notes: string
  openedDate: string | null
  finishedDate: string | null
  status: 'PENDING' | 'ACTIVE' | 'CLOSED'
  createdAt: string
  updatedAt: string
}

// Cup Entry Types
export type CupSize = 
  | 'double'
  | 'quad'
  | '6oz'
  | '8oz'
  | '10oz'
  | '12oz'
  | '14oz'
  | '16oz'
  | '18oz'

export interface Cup {
  id: string
  size: CupSize
  cups_prepared: number
  cold: boolean
  withMilk: boolean
  useGroundCoffee: boolean
  activeBagId?: string
  contains_alcohol: boolean
  alcohol_types?: string[]
  contains_flavor: boolean
  flavors?: string[]
  timestamp: string
  createdAt: string
  updatedAt: string
}

// Waste Entry Types
export interface WasteEntry {
  id: string
  coffeeBagId: string
  date: string
  grams: number
  reason?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

// History Entry (combined view)
export interface HistoryEntry {
  id: string
  type: 'cup' | 'waste' | 'bag_opened' | 'bag_finished'
  timestamp: string
  data: any
}

// Maintenance Types
export type MaintenanceType = 'CLEAN' | 'DESCALE'

export interface MaintenanceRecord {
  id: string
  maintenanceType: MaintenanceType
  date: string
  notes?: string
  createdAt: string
}

export interface MaintenanceStatus {
  cupsSinceClean: number
  cupsSinceDescale: number
  needsClean: boolean
  needsDescale: boolean
  cupsToClean: number | null
  cupsToDescale: number | null
  cleanSoon: boolean
  descaleSoon: boolean
  lastCleanDate: string | null
  lastDescaleDate: string | null
}

// Cafeteria Benchmark Types (feeds coffee_WIP.py's price benchmark, not
// used by the app's own features)
export interface CafeteriaBenchmark {
  id: string
  year: number
  cafeteriaName: string
  city: string
  price: number
  latitude: number | null
  longitude: number | null
  createdAt: string
}

// Sync Queue Types
export interface SyncQueueItem {
  id: string
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  endpoint: string
  data?: any
  timestamp: string
  retryCount: number
  lastError?: string
  status: 'pending' | 'in_progress' | 'failed'
}

// Filter Query Types
export interface HistoryFilters {
  startDate?: string
  endDate?: string
  bagId?: string
  groundCoffeeOnly?: boolean
  coldCoffeeOnly?: boolean
  withMilkOnly?: boolean
  alcoholOnly?: boolean
}

// KPI snapshot written by coffee-consumption-analytics/source/export_kpis.py.
// Only the fields the mobile tab uses are typed; the full payload has more
// (ML, VAN/TIR, ranking...) for the web dashboard.
export interface KpiMonth {
  month_period: string
  total_cups: number
  active_days: number
  cups_per_day: number
  on_vacation: boolean
  had_visitors: boolean
}

export interface KpiPayload {
  generated_at: string
  resumen: {
    total_cups: number
    avg_cost_per_cup: number
    total_spent: number
  }
  bolsa_actual: {
    coffee_name: string
    roaster: string
    opened_date: string
    weight_grams: number
    remaining_grams: number
    cups_so_far: number
    predicted_total_cups: number | null
    rate_remaining_days: number | null
    rate_close_date: string | null
    season_remaining_days: number | null
    season_close_date: string | null
    model_remaining_days: number | null
    model_close_date: string | null
  } | null
  mensual: KpiMonth[]
  tendencia: { slope: number | null; trend_direction: 'increasing' | 'decreasing' | 'stable' | null }
  dinero: {
    net_savings_total: number
    monthly_savings: number
    profit_after_roi: number
    machine_cost: number
  }
}

export interface KpiResponse {
  generatedAt: string | null
  payload: KpiPayload | null
  refreshing: boolean
  refreshError: string | null
}
