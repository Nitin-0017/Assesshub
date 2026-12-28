import { ChevronRight, Menu, RefreshCw } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

const ROUTE_META: Record<string, { label: string; context: string }> = {
  '/': {
    label: 'Overview',
    context: 'AI-powered sales intelligence',
  },
  '/agent': {
    label: 'Agent Control',
    context: 'Autonomous lead intelligence orchestrator',
  },
  '/discovery': {
    label: 'Discovery',
    context: 'Target accounts & persisted run history',
  },
  '/leads': {
    label: 'Leads',
    context: 'Live opportunity pipeline',
  },
  '/decision-makers': {
    label: 'Decision-Makers',
    context: 'Public-source verified leadership intelligence',
  },
  '/outreach': {
    label: 'Outreach',
    context: 'Draft workspace',
  },
  '/evaluation': {
    label: 'Evaluation',
    context: 'Synthetic benchmark fixtures (T01–T12)',
  },
}

export function TopHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const location = useLocation()
  const { apiState, isLoading, refreshAll } = useApp()
  const meta = ROUTE_META[location.pathname] ?? ROUTE_META['/']

  const statusPill =
    apiState === 'connected'
      ? {
          label: 'API connected',
          dot: 'bg-emerald-500',
          style: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        }
      : apiState === 'degraded'
        ? {
            label: 'DB degraded',
            dot: 'bg-amber-500',
            style: 'border-amber-200 bg-amber-50 text-amber-800',
          }
        : apiState === 'loading'
          ? {
              label: 'Connecting...',
              dot: 'bg-[#6545E8] animate-pulse',
              style: 'border-[#E9E8F2] bg-[#F7F7FC] text-[#5D5F75]',
            }
          : {
              label: 'Service unavailable',
              dot: 'bg-rose-500',
              style: 'border-rose-200 bg-rose-50 text-rose-700',
            }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[#E9E8F2] bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E9E8F2] bg-white text-[#17182B] transition-colors hover:bg-[#F7F7FC] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
          <span className="hidden text-[#74768C] sm:inline">Workspace</span>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[#B4B6C9] sm:inline" />
          <span className="truncate font-semibold text-[#17182B]">{meta.label}</span>
          <span className="hidden text-[#D1D0E0] md:inline">·</span>
          <span className="hidden truncate text-[#74768C] md:inline">{meta.context}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium ${statusPill.style}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusPill.dot}`} aria-hidden="true" />
          <span>{statusPill.label}</span>
        </span>

        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E9E8F2] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#5D5F75] transition-colors hover:border-[#D7D5E7] hover:bg-[#F7F7FC] hover:text-[#17182B] disabled:opacity-60"
          title="Refresh data from FastAPI backend"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>
    </header>
  )
}
