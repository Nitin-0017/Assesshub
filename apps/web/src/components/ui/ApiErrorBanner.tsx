import { AlertCircle, RefreshCw } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function ApiErrorBanner() {
  const { apiState, apiError, refreshAll, isLoading } = useApp()
  if (apiState !== 'offline' && apiState !== 'degraded') return null

  return (
    <div
      role="alert"
      className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/85 px-4 py-3.5 text-[13px] text-rose-900 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <div>
          <p className="font-semibold">Unable to load your workspace data.</p>
          <p className="mt-0.5 text-[12px] text-rose-800/90">
            {apiError ?? "We couldn't connect to the intelligence service. Please try again."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void refreshAll()}
        disabled={isLoading}
        className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-[9px] border border-rose-300 bg-white px-3 py-1.5 text-[12px] font-semibold text-rose-800 transition-colors hover:bg-rose-50 disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
        Retry
      </button>
    </div>
  )
}
