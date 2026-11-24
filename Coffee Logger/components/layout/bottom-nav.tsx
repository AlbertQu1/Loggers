'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Coffee, Wrench, Clock, Package, ChartColumn } from 'lucide-react'
import { useMaintenanceStatus } from '@/hooks/use-maintenance-status'

const NAV_ITEMS = [
  {
    href: '/new-cup',
    label: 'New Cup',
    icon: Coffee,
  },
  {
    href: '/bags',
    label: 'Bags',
    icon: Package,
  },
  {
    href: '/kpis',
    label: 'KPIs',
    icon: ChartColumn,
  },
  {
    href: '/waste',
    label: 'Care',
    icon: Wrench,
  },
  {
    href: '/history',
    label: 'History',
    icon: Clock,
  },
]

export function BottomNav() {
  const pathname = usePathname()
  const { needsClean, needsDescale, cleanSoon, descaleSoon } = useMaintenanceStatus(30000)
  // Care gets a flag: red when maintenance is due, amber when it's coming up.
  const careFlag = needsClean || needsDescale ? 'due' : cleanSoon || descaleSoon ? 'soon' : null

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex justify-around items-center h-16">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href)
          const flag = item.href === '/waste' ? careFlag : null

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
                isActive
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              title={flag ? `${item.label} — maintenance ${flag === 'due' ? 'due' : 'soon'}` : item.label}
            >
              <span className="relative">
                <Icon className="w-5 h-5" />
                {flag && (
                  <span
                    className={`absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-background ${
                      flag === 'due' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'
                    }`}
                    aria-label={flag === 'due' ? 'Maintenance due' : 'Maintenance soon'}
                  />
                )}
              </span>
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
