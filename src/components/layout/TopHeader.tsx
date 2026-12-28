import { ChevronRight, Menu, RotateCcw } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useApp } from '../../context/AppContext'

const ROUTE_META: Record<string, { label: string; context: string }> = {
  '/': {
    label: 'Overview',
    context: 'Sales intelligence workspace',
  },
  '/discovery': {
    label: 'Discovery',
    context: 'Target configuration & simulated preview',
  },
  '/leads': {
    label: 'Leads',
    context: 'Evidence-backed opportunity pipeline',
  },
  '/outreach': {
    label: 'Outreach',
    context: 'Personalised draft studio',
  },
  '/evaluation': {
    label: 'Evaluation',
    context: 'Synthetic benchmark & QA rubric',
  },
}

export function TopHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const location = useLocation()
  const { resetSampleData, uploadedFileName } = useApp()
  const meta = ROUTE_META[location.pathname] ?? ROUTE_META['/']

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
        <span className="hidden items-center gap-1.5 rounded-full border border-[#E9E8F2] bg-[#F7F7FC] px-3 py-1 text-[11.5px] font-medium text-[#5D5F75] sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#6545E8]" aria-hidden="true" />
          <span className="max-w-[180px] truncate">{uploadedFileName}</span>
        </span>

        <button
          type="button"
          onClick={resetSampleData}
          className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E9E8F2] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#5D5F75] transition-colors hover:border-[#D7D5E7] hover:bg-[#F7F7FC] hover:text-[#17182B]"
          title="Restore default sample preview data"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset preview</span>
        </button>
      </div>
    </header>
  )
}
