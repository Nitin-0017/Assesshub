import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  Play,
  Square,
  XCircle,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import { AIOrb } from '../components/ui/AIOrb'
import {
  api,
  type ApiAgentAccountRun,
  type ApiAgentRun,
  type ApiAgentStep,
} from '../lib/api'

const ACTIVE_STATUSES = new Set([
  'pending',
  'planning',
  'researching',
  'validating',
  'classifying',
  'aggregating',
])

export function AgentPage() {
  const { accounts, products, selectedProductId, setSelectedProductId, pushToast, refreshAll } =
    useApp()

  const [selectedAccounts, setSelectedAccounts] = useState<string[]>(['A01', 'A04', 'A10'])
  const [maxRounds, setMaxRounds] = useState(2)
  const [maxQueries, setMaxQueries] = useState(3)
  const [runs, setRuns] = useState<ApiAgentRun[]>([])
  const [activeRun, setActiveRun] = useState<ApiAgentRun | null>(null)
  const [steps, setSteps] = useState<ApiAgentStep[]>([])
  const [accountRuns, setAccountRuns] = useState<ApiAgentAccountRun[]>([])
  const [starting, setStarting] = useState(false)

  const loadRunDetails = useCallback(async (runId: number) => {
    try {
      const [run, stepList, accList] = await Promise.all([
        api.getAgentRun(runId),
        api.getAgentRunSteps(runId),
        api.getAgentRunAccounts(runId),
      ])
      setActiveRun(run)
      setSteps(stepList)
      setAccountRuns(accList)
      return run
    } catch {
      return null
    }
  }, [])

  const loadRuns = useCallback(async () => {
    try {
      const list = await api.getAgentRuns()
      setRuns(list)
      if (list.length > 0 && !activeRun) {
        await loadRunDetails(list[0].id)
      }
    } catch {
      // handled by ApiErrorBanner
    }
  }, [activeRun, loadRunDetails])

  useEffect(() => {
    let cancelled = false
    api
      .getAgentRuns()
      .then((list) => {
        if (cancelled) return
        setRuns(list)
        if (list.length > 0) {
          void loadRunDetails(list[0].id)
        }
      })
      .catch(() => {
        // handled by ApiErrorBanner
      })
    return () => {
      cancelled = true
    }
  }, [loadRunDetails])

  // Poll active run every 2.5s while running
  useEffect(() => {
    if (!activeRun || !ACTIVE_STATUSES.has(activeRun.status)) return
    const timer = window.setInterval(() => {
      void loadRunDetails(activeRun.id).then((updated) => {
        if (updated && !ACTIVE_STATUSES.has(updated.status)) {
          void loadRuns()
          void refreshAll()
        }
      })
    }, 2500)
    return () => window.clearInterval(timer)
  }, [activeRun, loadRunDetails, loadRuns, refreshAll])

  const toggleAccount = (id: string) => {
    setSelectedAccounts((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id],
    )
  }

  const handleStart = async () => {
    if (selectedAccounts.length === 0) {
      pushToast({ title: 'Select at least one account', tone: 'warning' })
      return
    }
    setStarting(true)
    try {
      const created = await api.startAgentRun({
        product_id: selectedProductId,
        account_ids: selectedAccounts,
        max_research_rounds: maxRounds,
        max_queries_per_account: maxQueries,
      })
      setRuns((prev) => [created, ...prev])
      setActiveRun(created)
      setSteps([])
      setAccountRuns([])
      pushToast({
        title: `Agent Run #${created.id} started`,
        description: `Processing ${selectedAccounts.length} account(s) via allowlisted tools.`,
        tone: 'info',
      })
    } catch (err) {
      pushToast({
        title: 'Could not start agent',
        description: err instanceof Error ? err.message : 'API error',
        tone: 'warning',
      })
    } finally {
      setStarting(false)
    }
  }

  const handleCancel = async () => {
    if (!activeRun) return
    try {
      const updated = await api.cancelAgentRun(activeRun.id)
      setActiveRun(updated)
      pushToast({ title: `Cancelled Run #${updated.id}`, tone: 'info' })
    } catch (err) {
      pushToast({
        title: 'Cancel failed',
        description: err instanceof Error ? err.message : 'API error',
        tone: 'warning',
      })
    }
  }

  const isRunning = activeRun ? ACTIVE_STATUSES.has(activeRun.status) : false
  const progressPct =
    activeRun && activeRun.total_accounts > 0
      ? Math.round((activeRun.completed_accounts / activeRun.total_accounts) * 100)
      : 0

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Agent Control Center
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Autonomous Lead Intelligence Agent
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Bounded, tool-restricted orchestration reusing existing research and classification
            engines.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DDD5FB] bg-[#F4F1FF] px-3 py-1 text-[12px] font-medium text-[#5B3FD4]">
          <Bot className="h-3.5 w-3.5" />
          Allowlisted tools · Persistent execution history
        </span>
      </div>

      {/* Config */}
      <section className="mb-6 rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="agent-product" className="text-[12.5px] font-semibold text-[#17182B]">
              Product
            </label>
            <select
              id="agent-product"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="mt-2 w-full rounded-[10px] border border-[#E2E0EE] bg-white px-3 py-2 text-[13px] font-medium text-[#17182B] focus:border-[#6545E8] focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_id} — {p.product_name}
                </option>
              ))}
            </select>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="max-rounds" className="text-[11.5px] font-medium text-[#74768C]">
                  Max rounds
                </label>
                <input
                  id="max-rounds"
                  type="number"
                  min={1}
                  max={5}
                  value={maxRounds}
                  onChange={(e) => setMaxRounds(Math.max(1, Math.min(5, Number(e.target.value))))}
                  className="mt-1 w-full rounded-[9px] border border-[#E2E0EE] px-3 py-1.5 text-[13px] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="max-queries" className="text-[11.5px] font-medium text-[#74768C]">
                  Max queries/acct
                </label>
                <input
                  id="max-queries"
                  type="number"
                  min={1}
                  max={8}
                  value={maxQueries}
                  onChange={(e) => setMaxQueries(Math.max(1, Math.min(8, Number(e.target.value))))}
                  className="mt-1 w-full rounded-[9px] border border-[#E2E0EE] px-3 py-1.5 text-[13px] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="text-[12.5px] font-semibold text-[#17182B]">
              Target accounts ({selectedAccounts.length} selected)
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {accounts.map((acc) => {
                const checked = selectedAccounts.includes(acc.account_id)
                return (
                  <button
                    key={acc.account_id}
                    type="button"
                    onClick={() => toggleAccount(acc.account_id)}
                    className={`rounded-[9px] border px-2.5 py-2 text-left text-[12px] transition-colors ${
                      checked
                        ? 'border-[#6545E8] bg-[#F4F1FF] text-[#17182B]'
                        : 'border-[#ECEBF4] bg-[#FBFBFF] text-[#5D5F75] hover:border-[#D3D1E4]'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-semibold text-[#6545E8]">
                      {acc.account_id}
                    </div>
                    <div className="truncate font-medium">{acc.company_name}</div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EFF7] pt-4">
          <div className="text-[12px] text-[#74768C]">
            Uses FastAPI BackgroundTasks (MVP single-process runner). No outreach is generated.
          </div>
          <div className="flex items-center gap-2">
            {isRunning && (
              <button
                type="button"
                onClick={() => void handleCancel()}
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-rose-200 bg-rose-50 px-4 py-2 text-[13px] font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Cancel Run
              </button>
            )}
            <button
              type="button"
              disabled={starting || isRunning}
              onClick={() => void handleStart()}
              className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-5 py-2 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {starting ? 'Starting...' : 'Start Agent'}
            </button>
          </div>
        </div>
      </section>

      {/* Live status */}
      <section className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F1024] via-[#13132E] to-[#1A1638] p-6 text-white shadow-[0_18px_48px_-18px_rgba(16,17,38,0.6)]">
        <div className="flex flex-col items-center gap-6 lg:flex-row">
          <div className="flex flex-col items-center gap-4 sm:flex-row lg:w-[38%]">
            <AIOrb active={isRunning} size="sm" />
            <div className="text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#CFC8FF]">
                <Clock className="h-3 w-3" />
                {activeRun ? activeRun.status : 'Standby'}
              </span>
              <h3 className="mt-2 text-[19px] font-semibold">
                {activeRun ? `Agent Run #${activeRun.id}` : 'Ready to run'}
              </h3>
              <p className="mt-1 text-[12px] text-[#A8ABD0]">
                {activeRun?.current_action ?? activeRun?.stop_reason ?? 'Select accounts and click Start Agent.'}
              </p>
              {activeRun && (
                <div className="mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#5268F5] transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="grid w-full flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: 'Accounts',
                value: activeRun
                  ? `${activeRun.completed_accounts}/${activeRun.total_accounts}`
                  : '0/0',
              },
              { label: 'Search calls', value: activeRun?.total_search_calls ?? 0 },
              { label: 'AI calls', value: activeRun?.total_llm_calls ?? 0 },
              { label: 'New evidence', value: activeRun?.total_evidence_discovered ?? 0 },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 text-center"
              >
                <div className="text-[11px] text-[#9A9DC2]">{s.label}</div>
                <div className="mt-1 text-[20px] font-semibold tabular-nums">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Activity timeline + History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#6545E8]" />
            <h3 className="text-[15px] font-semibold text-[#17182B]">
              Persisted Agent Activity Timeline
            </h3>
          </div>

          {steps.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-[#74768C]">
              No execution steps recorded yet. Start a run or select a historical run.
            </p>
          ) : (
            <div className="max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className="flex items-start gap-3 rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] px-3.5 py-2.5 text-[12.5px]"
                >
                  {step.status === 'failed' ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#6545E8]">
                        #{step.step_number} {step.action}
                      </span>
                      {step.account_id && (
                        <span className="rounded bg-[#EEF2FF] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4353C6]">
                          {step.account_id}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[#323449]">{step.decision_reason}</p>
                    {step.output_summary && (
                      <p className="mt-0.5 text-[11.5px] text-[#74768C]">{step.output_summary}</p>
                    )}
                    {step.error_message && (
                      <p className="mt-0.5 text-[11.5px] text-rose-700">{step.error_message}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {accountRuns.length > 0 && (
            <div className="mt-5 border-t border-[#F0EFF7] pt-4">
              <h4 className="mb-2 text-[13px] font-semibold text-[#17182B]">Account Outcomes</h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {accountRuns.map((ar) => (
                  <div
                    key={ar.id}
                    className="rounded-lg border border-[#ECEBF4] px-3 py-2 text-[12px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-[#17182B]">
                      <span>{ar.account_id}</span>
                      <span className="text-[#6545E8]">{ar.final_intent ?? ar.status}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#74768C]">
                      {ar.final_evidence_status ?? ar.status} · {ar.search_calls} search ·{' '}
                      {ar.llm_calls} AI
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-4">
          <h3 className="mb-3 text-[15px] font-semibold text-[#17182B]">Previous Runs</h3>
          {runs.length === 0 ? (
            <p className="text-[12.5px] text-[#74768C]">No historical agent runs yet.</p>
          ) : (
            <div className="space-y-2">
              {runs.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => void loadRunDetails(r.id)}
                  className={`w-full rounded-xl border p-3 text-left text-[12px] transition-colors ${
                    activeRun?.id === r.id
                      ? 'border-[#6545E8] bg-[#F4F1FF]'
                      : 'border-[#ECEBF4] bg-[#FBFBFF] hover:bg-[#F5F4FB]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#17182B]">
                      Run #{r.id} · {r.product_id}
                    </span>
                    <span className="text-[11px] font-medium text-[#6545E8]">{r.status}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#74768C]">
                    {r.completed_accounts}/{r.total_accounts} accounts · {r.total_search_calls}{' '}
                    search · {r.total_llm_calls} AI
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  )
}
