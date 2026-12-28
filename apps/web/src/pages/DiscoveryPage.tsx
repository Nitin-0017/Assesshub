import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { AIOrb } from '../components/ui/AIOrb'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import {
  api,
  type ApiDiscoveryLogEntry,
  type ApiProviderStatus,
} from '../lib/api'

export function DiscoveryPage() {
  const {
    accounts,
    products,
    selectedProductId,
    setSelectedProductId,
    discoveryRuns,
    createDiscoveryRun,
    refreshAll,
    isLoading,
  } = useApp()

  const [providerStatus, setProviderStatus] = useState<ApiProviderStatus | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [note, setNote] = useState('')
  const [selectedRunLogs, setSelectedRunLogs] = useState<ApiDiscoveryLogEntry[]>([])
  const [activeLogRunId, setActiveLogRunId] = useState<number | null>(null)

  useEffect(() => {
    void api
      .getProviderStatus()
      .then(setProviderStatus)
      .catch(() => setProviderStatus(null))
  }, [])

  const activeProduct =
    products.find((p) => p.product_id === selectedProductId) ?? products[0] ?? null

  const latestRun = discoveryRuns[0] ?? null

  const handleRunDiscovery = async () => {
    if (submitting) return
    setSubmitting(true)
    const run = await createDiscoveryRun(
      selectedProductId,
      note.trim() || 'Phase 3 discovery run',
    )
    setNote('')
    setSubmitting(false)
    await refreshAll()
    if (run) {
      void loadLogs(run.id)
    }
  }

  const loadLogs = async (runId: number) => {
    setActiveLogRunId(runId)
    try {
      const logs = await api.getDiscoveryRunLogs(runId)
      setSelectedRunLogs(logs)
    } catch {
      setSelectedRunLogs([])
    }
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
            Evidence-backed public-source research across your target banking accounts.
          </p>
        </div>

        {providerStatus && (
          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${
              providerStatus.ready_for_live_research
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {providerStatus.ready_for_live_research ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {providerStatus.ready_for_live_research
              ? `Ready · ${providerStatus.search_provider} + ${providerStatus.llm_provider}`
              : 'Credentials required for live research'}
          </span>
        )}
      </div>

      {/* Provider config status banner */}
      {providerStatus && !providerStatus.ready_for_live_research && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-[13px] text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Provider configuration needed: </span>
            {providerStatus.message} Triggering a run without keys records an honest{' '}
            <code className="rounded bg-amber-100/80 px-1 py-0.5 text-[11.5px]">failed</code>{' '}
            status (HTTP 503) — no fake leads are ever generated.
          </div>
        </div>
      )}

      {/* Product selector + Run trigger */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="product-select" className="text-[13px] font-semibold text-[#17182B]">
                AssessHub product / use case
              </label>
              <select
                id="product-select"
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                disabled={products.length === 0}
                className="mt-2.5 w-full rounded-[10px] border border-[#E2E0EE] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#17182B] focus:border-[#6545E8] focus:outline-none disabled:opacity-60"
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
              <textarea
                id="run-note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Controlled live discovery for P01 across A01–A10..."
                className="mt-2.5 flex-1 resize-none rounded-[10px] border border-[#E2E0EE] bg-[#FBFBFF] px-3.5 py-2.5 text-[13px] text-[#17182B] placeholder:text-[#989AB0] focus:border-[#6545E8] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EFF7] pt-5">
            <div className="text-[12.5px] text-[#74768C]">
              Target accounts loaded:{' '}
              <span className="font-semibold text-[#17182B]">{accounts.length}</span>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              disabled={submitting}
              onClick={() => void handleRunDiscovery()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:opacity-65"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {submitting ? 'Running discovery...' : 'Run Live Discovery'}
            </motion.button>
          </div>
        </section>

        <aside className="rounded-[14px] border border-[#E3DFF8] bg-gradient-to-br from-[#F6F4FF] via-[#F2F3FE] to-white p-6 shadow-[var(--shadow-card)] lg:col-span-4">
          <h3 className="text-[15.5px] font-semibold text-[#17182B]">Pipeline guardrails</h3>
          <ul className="mt-4 space-y-3">
            {[
              { icon: Search, text: 'Approved public sources only; respects robots.txt' },
              { icon: ShieldCheck, text: 'Deterministic SHA-256 duplicate prevention' },
              { icon: Sparkles, text: 'Provisional "Needs review" until Phase 4 scoring' },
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

      {/* Live AI Research Workspace with backend metrics */}
      <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F1024] via-[#13132E] to-[#1A1638] p-6 text-white shadow-[0_18px_48px_-18px_rgba(16,17,38,0.6)] sm:p-8">
        <div className="relative z-10 flex flex-col items-center gap-8 lg:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row lg:w-[40%]">
            <AIOrb active={submitting} size="sm" />
            <div className="text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#CFC8FF]">
                <Clock className="h-3 w-3" />
                {latestRun ? latestRun.status : 'Standby'}
              </span>
              <h3 className="mt-2.5 text-[20px] font-semibold text-white">
                {latestRun ? `Run #${latestRun.id} telemetry` : 'Research Engine'}
              </h3>
              <p className="mt-1 max-w-[260px] text-[12.5px] text-[#A8ABD0]">
                All metrics below come directly from PostgreSQL discovery run records.
              </p>
            </div>
          </div>

          <div className="grid w-full flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Discovered', value: latestRun?.sources_found ?? 0 },
              { label: 'Fetched', value: latestRun?.sources_verified ?? 0 },
              { label: 'Verified dates', value: latestRun?.verified_dates_count ?? 0 },
              { label: 'Relevant', value: latestRun?.relevant_signals ?? 0 },
              { label: 'Eligible', value: latestRun?.classification_eligible_count ?? 0 },
              { label: 'Duplicates', value: latestRun?.duplicates_skipped ?? 0 },
              { label: 'Rate-limited', value: latestRun?.rate_limited_requests ?? 0 },
              { label: 'Perm errors', value: latestRun?.permanent_provider_errors ?? 0 },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 text-center"
              >
                <div className="text-[11px] text-[#9A9DC2]">{stat.label}</div>
                <div className="mt-1 text-[20px] font-semibold text-white tabular-nums">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Run history + expandable logs */}
      <section className="mb-6 rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[15.5px] font-semibold text-[#17182B]">Discovery run history</h3>
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6545E8] hover:underline"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {discoveryRuns.length === 0 ? (
          <p className="text-[13px] text-[#74768C]">No discovery runs recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {discoveryRuns.map((run) => (
              <div
                key={run.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] px-4 py-3 text-[12.5px]"
              >
                <div>
                  <div className="font-semibold text-[#17182B]">
                    Run #{run.id} · {run.product_id ?? 'P01'}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#74768C]">
                    {new Date(run.started_at).toLocaleString()}
                    {run.note ? ` — ${run.note}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      run.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : run.status === 'partially_completed'
                          ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                          : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    }`}
                  >
                    {run.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadLogs(run.id)}
                    className="rounded-md border border-[#E2E0EE] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#3E4056] hover:bg-[#F7F7FC]"
                  >
                    Logs
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeLogRunId !== null && (
          <div className="mt-4 rounded-xl border border-[#E9E8F2] bg-[#101126] p-4 font-mono text-[11.5px] text-[#D4D6F0]">
            <div className="mb-2 text-[#9A9DC2]">Execution logs · Run #{activeLogRunId}</div>
            {selectedRunLogs.length === 0 ? (
              <div className="text-[#7F82A3]">No log entries recorded.</div>
            ) : (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {selectedRunLogs.map((log, i) => (
                  <div key={i}>
                    <span className="text-[#8B5CF6]">[{log.level}]</span>{' '}
                    {log.account_id ? <span className="text-[#60A5FA]">{log.account_id}: </span> : null}
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Target accounts */}
      <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#6545E8]" />
          <h3 className="text-[15px] font-semibold text-[#17182B]">Target accounts</h3>
          <span className="rounded-full bg-[#F2EFFE] px-2 py-0.5 text-[11px] font-semibold text-[#6545E8] tabular-nums">
            {accounts.length}
          </span>
        </div>

        {isLoading ? (
          <div className="skeleton-shimmer h-16 w-full rounded-xl" />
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
    </PageTransition>
  )
}
