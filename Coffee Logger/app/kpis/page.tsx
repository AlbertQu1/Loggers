import { KpisDashboard } from '@/components/screens/kpis/kpis-dashboard'

export const metadata = {
  title: 'KPIs - Coffee Logger',
}

export default function KpisPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">KPIs</h1>
        <p className="text-muted-foreground mt-2">Your coffee at a glance</p>
      </div>

      <KpisDashboard />
    </div>
  )
}
