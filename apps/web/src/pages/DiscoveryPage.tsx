import { useState } from 'react'
import { motion } from 'motion/react'
import {
  Building2,
  Clock,
  ExternalLink,
  Info,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { AIOrb } from '../components/ui/AIOrb'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'

export function DiscoveryPage() {
  const {
    accounts,
    products,
    selectedProductId,
    setSelectedProductId,
    discoveryRuns,
    createDiscoveryRun,
    isLoading,
  } = useApp()

  const [submitting, setSubmitting] = useState(false)
  const [note, setNote] = useState('')

  const activeProduct =
    products.find((p) => p.product_id === selectedProductId) ?? products[0] ?? null

  const handleRecordRun = async () => {
    if (submitting) return
    setSubmitting(true)
    await createDiscoveryRun(
      selectedProductId,
      note.trim() || 'Phase 2 persisted run record — live AI research not connected yet.',
    )
    setNote('')
    setSubmitting(false)
  }

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Discovery
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Discover opportunities.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Configure target accounts and record persisted discovery runs in PostgreSQL.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[12px] font-medium text-amber-800">
          <Info className="h-3.5 w-3.5" />
          Live AI research deferred to Phase 3
        </span>
      </div>

      {/* Product selector + Run creator */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="product-select" className="text-[13px] font-semibold text-[#17182B]">
                AssessHub product / use case
              </label>
              <p className="mt-0.5 text-[12px] text-[#74768C]">
                Loaded from PostgreSQL <code className="text-[11px]">products</code> table.
              </p>

              <select
                id="product-select"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                disabled={products.length === 0}
                className="mt-3 w-full rounded-[10px] border border-[#E2E0EE] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#17182B] focus:border-[#6545E8] focus:outline-none disabled:opacity-60"
              >
                {products.length === 0 ? (
                  <option value="P01">No products loaded</option>
                ) : (
                  products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_id} — {p.product_name}
                    </option>
                  ))
                )}
              </select>

              {activeProduct && (
                <div className="mt-3 rounded-xl border border-[#ECEAF6] bg-[#F8F7FC] p-3.5 text-[12.5px] leading-relaxed text-[#4E5066]">
                  <p>{activeProduct.description}</p>
                  {activeProduct.likely_buyer && (
                    <p className="mt-2 text-[11.5px] font-medium text-[#6545E8]">
                      Likely buyer: {activeProduct.likely_buyer}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col">
              <label htmlFor="run-note" className="text-[13px] font-semibold text-[#17182B]">
                Run note (optional)
              </label>
              <p className="mt-0.5 text-[12px] text-[#74768C]">
                Persisted with status <code className="text-[11px]">pending_ai_backend</code>.
              </p>
              <textarea
                id="run-note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Initial run configuration for India banking targets..."
                className="mt-3 flex-1 resize-none rounded-[10px] border border-[#E2E0EE] bg-[#FBFBFF] px-3.5 py-2.5 text-[13px] text-[#17182B] placeholder:text-[#989AB0] focus:border-[#6545E8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EFF7] pt-5">
            <div className="text-[12.5px] text-[#74768C]">
              Target accounts seeded:{' '}
              <span className="font-semibold text-[#17182B]">{accounts.length}</span>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              disabled={submitting}
              onClick={() => void handleRecordRun()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:opacity-65"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {submitting ? 'Saving run...' : 'Create Discovery Run Record'}
            </motion.button>
          </div>
        </section>

        <aside className="rounded-[14px] border border-[#E3DFF8] bg-gradient-to-br from-[#F6F4FF] via-[#F2F3FE] to-white p-6 shadow-[var(--shadow-card)] lg:col-span-4">
          <h3 className="text-[15.5px] font-semibold text-[#17182B]">Phase 2 scope</h3>
          <p className="mt-1 text-[12.5px] text-[#666882]">
            Backend persistence is live; autonomous web research starts in Phase 3.
          </p>
          <ul className="mt-4 space-y-3">
            {[
              { icon: Search, text: 'POST /api/discovery/runs persists real DB records' },
              { icon: ShieldCheck, text: 'Deterministic SHA-256 fingerprint prevents duplicates' },
              { icon: Sparkles, text: 'Live LLM discovery & source verification pending' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <li key={item.text} className="flex items-start gap-2.5 text-[12.5px] text-[#3E4056]">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#6545E8]" />
                  <span>{item.text}</span>
                </li>
              )
            })}
          </ul>
        </aside>
      </div>

      {/* Seeded target accounts */}
      <section className="mb-6 rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#6545E8]" />
            <h3 className="text-[15px] font-semibold text-[#17182B]">Target accounts</h3>
            <span className="rounded-full bg-[#F2EFFE] px-2 py-0.5 text-[11px] font-semibold text-[#6545E8] tabular-nums">
              {accounts.length}
            </span>
          </div>
          <span className="text-[12px] text-[#74768C]">From GET /api/accounts</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-14 rounded-lg" />
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <p className="text-[13px] text-[#74768C]">
            No accounts loaded. Run the backend seed script or verify API connectivity.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {accounts.map((acc) => (
              <div
                key={acc.account_id}
                className="flex flex-col justify-between rounded-[10px] border border-[#ECEBF4] bg-[#FBFBFF] p-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-semibold text-[#6545E8]">
                      {acc.account_id}
                    </span>
                    {acc.official_career_url && (
                      <a
                        href={acc.official_career_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#8E90A6] hover:text-[#6545E8]"
                        title="Open official careers page"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="mt-1 truncate text-[13px] font-semibold text-[#17182B]">
                    {acc.company_name}
                  </div>
                </div>
                <div className="mt-1.5 truncate text-[11px] text-[#74768C]">{acc.target_role}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Persisted run history + AI Orb standby */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F1024] via-[#13132E] to-[#1A1638] p-6 text-white shadow-[0_18px_48px_-18px_rgba(16,17,38,0.6)] sm:p-8">
        <div className="relative z-10 flex flex-col items-center gap-8 lg:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row lg:w-[44%]">
            <AIOrb active={submitting} size="sm" />
            <div className="text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#CFC8FF]">
                <Clock className="h-3 w-3" />
                Standby · Phase 3 pending
              </span>
              <h3 className="mt-2.5 text-[20px] font-semibold text-white">
                Discovery Run History
              </h3>
              <p className="mt-1 max-w-[290px] text-[13px] text-[#A8ABD0]">
                Every recorded run is persisted in PostgreSQL. No external sites are crawled yet.
              </p>
            </div>
          </div>

          <div className="w-full flex-1">
            {discoveryRuns.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-5 py-8 text-center text-[13px] text-[#A8ABD0]">
                No persisted discovery runs yet. Click &ldquo;Create Discovery Run Record&rdquo; above.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                {discoveryRuns.map((run) => (
                  <div
                    key={run.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[12.5px]"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        Run #{run.id} · {run.product_id ?? 'P01'}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[#9A9DC2]">
                        {new Date(run.started_at).toLocaleString()}
                        {run.note ? ` — ${run.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-amber-400/25">
                        {run.status}
                      </span>
                      <span className="text-[11px] text-[#A8ABD0] tabular-nums">
                        {run.signals_found} sig · {run.duplicates_skipped} dup
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  )
}
