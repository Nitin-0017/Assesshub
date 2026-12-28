import { useEffect, useMemo, useState } from 'react'
import {
  Beaker,
  CheckCircle2,
  Database,
  ExternalLink,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { NumberTicker } from '../components/ui/NumberTicker'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import {
  api,
  type ApiAuditRow,
  type ApiBenchmarkCase,
  type ApiBenchmarkRun,
} from '../lib/api'

type AuditFilter = 'All' | 'Eligible' | 'Excluded' | 'Stale' | 'Missing date' | 'Needs Review'
const AUDIT_FILTERS: AuditFilter[] = [
  'All',
  'Eligible',
  'Excluded',
  'Stale',
  'Missing date',
  'Needs Review',
]

export function EvaluationPage() {
  const { evalFixtures, pushToast } = useApp()
  const [runs, setRuns] = useState<ApiBenchmarkRun[]>([])
  const [activeRun, setActiveRun] = useState<ApiBenchmarkRun | null>(null)
  const [cases, setCases] = useState<ApiBenchmarkCase[]>([])
  const [auditRows, setAuditRows] = useState<ApiAuditRow[]>([])
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('All')
  const [running, setRunning] = useState(false)

  useEffect(() => {
    void api
      .getBenchmarkRuns()
      .then((list) => {
        setRuns(list)
        if (list.length > 0) {
          setActiveRun(list[0])
          return api.getBenchmarkRunCases(list[0].id).then(setCases)
        }
      })
      .catch(() => {})
    void api.getEvidenceAudit().then(setAuditRows).catch(() => {})
  }, [])

  const filteredAudit = useMemo(() => {
    return auditRows.filter((row) => {
      if (auditFilter === 'All') return true
      if (auditFilter === 'Eligible') return row.eligibility_status === 'eligible'
      if (auditFilter === 'Excluded') return row.eligibility_status === 'excluded'
      if (auditFilter === 'Stale') return row.eligibility_reasons.includes('STALE_EVIDENCE')
      if (auditFilter === 'Missing date') return row.date_verification_status === 'missing'
      if (auditFilter === 'Needs Review') return row.intent_label === 'Needs Review'
      return true
    })
  }, [auditRows, auditFilter])

  const liveEligible = auditRows.filter((r) => r.eligibility_status === 'eligible').length
  const liveExcluded = auditRows.filter((r) => r.eligibility_status === 'excluded').length
  const liveLlm = auditRows.filter((r) => r.used_llm).length
  const liveVerifiedDates = auditRows.filter((r) => r.date_verification_status === 'verified').length

  const handleRunBenchmark = async () => {
    if (running) return
    setRunning(true)
    try {
      const created = await api.triggerBenchmarkRun()
      setRuns((prev) => [created, ...prev])
      setActiveRun(created)
      const caseList = await api.getBenchmarkRunCases(created.id)
      setCases(caseList)
      pushToast({
        title: `Benchmark Run #${created.id} complete`,
        description: `Accuracy: ${Math.round(created.accuracy * 100)}% (${created.correct}/${created.total_cases})`,
        tone: 'success',
      })
    } catch (err) {
      pushToast({
        title: 'Benchmark failed',
        description: err instanceof Error ? err.message : 'API error',
        tone: 'warning',
      })
    } finally {
      setRunning(false)
    }
  }

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Evaluation &amp; Audit
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Benchmark &amp; Evidence Audit
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Synthetic benchmark fixtures and live PostgreSQL evidence audit kept strictly separate.
          </p>
        </div>

        <button
          type="button"
          disabled={running}
          onClick={() => void handleRunBenchmark()}
          className="inline-flex w-fit items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:opacity-65"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          {running ? 'Running benchmark...' : 'Run Benchmark (T01–T12)'}
        </button>
      </div>

      {/* SECTION 1: LIVE EVIDENCE AUDIT (PostgreSQL) */}
      <section className="mb-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#6545E8]" />
            <h2 className="text-[17px] font-semibold text-[#17182B]">
              Live Evidence Evaluation (PostgreSQL)
            </h2>
          </div>
          <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11.5px] font-medium text-[#4353C6]">
            Real data · Ground-truth accuracy not computed
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[
            { label: 'Real records', value: auditRows.length, note: 'Persisted in leads table' },
            { label: 'Eligible for AI', value: liveEligible, note: 'Passed source & date policy' },
            { label: 'Excluded by policy', value: liveExcluded, note: 'Blocked or future-dated' },
            { label: 'Verified dates / LLM', value: `${liveVerifiedDates} / ${liveLlm}`, note: 'Verified date / Groq evaluated' },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-[14px] border border-[#E9E8F2] bg-white p-4 shadow-[var(--shadow-card)]"
            >
              <div className="text-[12px] font-medium text-[#74768C]">{c.label}</div>
              <div className="mt-1.5 text-[24px] font-semibold text-[#17182B] tabular-nums">
                {c.value}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#8E90A6]">{c.note}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {AUDIT_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setAuditFilter(f)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                auditFilter === f
                  ? 'border-[#6545E8] bg-[#6545E8] text-white'
                  : 'border-[#E9E8F2] bg-white text-[#5D5F75] hover:bg-[#F7F7FC]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                  <th className="py-3 pr-2 pl-4">Lead / Account</th>
                  <th className="px-2 py-3">Source &amp; Tier</th>
                  <th className="px-2 py-3">Pub. Date / Status</th>
                  <th className="px-2 py-3">Eligibility</th>
                  <th className="px-2 py-3">Intent / Conf</th>
                  <th className="px-2 py-3">Rule &amp; Type</th>
                  <th className="py-3 pr-4 pl-2 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F1F9]">
                {filteredAudit.map((row) => (
                  <tr key={row.lead_id} className="hover:bg-[#FAF9FE]">
                    <td className="py-3 pr-2 pl-4 align-top">
                      <div className="font-mono text-[11.5px] font-semibold text-[#6545E8]">
                        {row.lead_id}
                      </div>
                      <div className="font-medium text-[#17182B]">{row.company_name}</div>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <div className="truncate max-w-[160px] text-[#323449]">
                        {row.source_domain ?? '—'}
                      </div>
                      <div className="text-[11px] text-[#8E90A6]">{row.source_category}</div>
                    </td>
                    <td className="px-2 py-3 align-top whitespace-nowrap">
                      <div className="font-medium text-[#17182B]">
                        {row.published_date ?? 'Missing'}
                      </div>
                      <div className="text-[11px] text-[#8E90A6]">
                        {row.date_verification_status}
                      </div>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                          row.eligibility_status === 'eligible'
                            ? 'bg-emerald-50 text-emerald-800'
                            : row.eligibility_status === 'excluded'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.eligibility_status}
                      </span>
                    </td>
                    <td className="px-2 py-3 align-top">
                      <IntentBadge intent={row.intent_label} compact />
                      <div className="mt-1 text-[11px] text-[#74768C] tabular-nums">
                        {row.confidence !== null
                          ? `${Math.round(row.confidence * 100)}%`
                          : 'Not evaluated'}
                      </div>
                    </td>
                    <td className="max-w-[220px] px-2 py-3 align-top">
                      <div className="font-mono text-[10.5px] text-[#5B3FD4]">
                        {row.matched_rules[0] ?? '—'}
                      </div>
                      <div className="text-[11px] text-[#74768C]">{row.signal_type}</div>
                    </td>
                    <td className="py-3 pr-4 pl-2 text-right align-top">
                      {row.source_url ? (
                        <a
                          href={row.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#6545E8] hover:underline"
                        >
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredAudit.length === 0 && (
            <div className="py-10 text-center text-[13px] text-[#74768C]">
              No live evidence records match this filter.
            </div>
          )}
        </div>
      </section>

      {/* SECTION 2: SYNTHETIC BENCHMARK (T01-T12) */}
      <div className="mb-4 flex items-center gap-2 border-t border-[#E9E8F2] pt-8">
        <Beaker className="h-4 w-4 text-[#6545E8]" />
        <h2 className="text-[17px] font-semibold text-[#17182B]">
          Synthetic Benchmark (T01–T12)
        </h2>
      </div>

      {/* Required academic honesty disclaimer */}
      <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-[#DCD6FA] bg-[#F4F1FF] px-4 py-3 text-[12.5px] text-[#4C34B5]">
        <Beaker className="h-4 w-4 shrink-0" />
        <span>
          Benchmark metrics are calculated on 12 synthetic labelled fixtures. They validate
          expected classification behavior but do not establish real-world model accuracy.
        </span>
      </div>

      <section className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-5">
        {[
          {
            label: 'Accuracy',
            value: activeRun ? Math.round(activeRun.accuracy * 100) : 0,
            suffix: '%',
            note: activeRun ? `${activeRun.correct}/${activeRun.total_cases} correct` : 'Not run yet',
          },
          {
            label: 'Macro Precision',
            value: activeRun ? Math.round(activeRun.macro_precision * 100) : 0,
            suffix: '%',
            note: 'Unweighted class avg',
          },
          {
            label: 'Macro Recall',
            value: activeRun ? Math.round(activeRun.macro_recall * 100) : 0,
            suffix: '%',
            note: 'Unweighted class avg',
          },
          {
            label: 'Macro F1',
            value: activeRun ? Math.round(activeRun.macro_f1 * 100) : 0,
            suffix: '%',
            note: 'Harmonic mean',
          },
          {
            label: 'Weighted F1',
            value: activeRun ? Math.round(activeRun.weighted_f1 * 100) : 0,
            suffix: '%',
            note: 'Weighted by support',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)]"
          >
            <div className="text-[12px] font-medium text-[#74768C]">{card.label}</div>
            <div className="mt-2 text-[28px] leading-none font-semibold tracking-[-0.03em] text-[#17182B]">
              {activeRun ? <NumberTicker value={card.value} suffix={card.suffix} /> : '—'}
            </div>
            <div className="mt-1.5 text-[11.5px] text-[#8E90A6]">{card.note}</div>
          </div>
        ))}
      </section>

      {activeRun && (
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-7">
            <h3 className="text-[15px] font-semibold text-[#17182B]">Confusion Matrix</h3>
            <p className="mt-0.5 text-[12px] text-[#74768C]">
              Rows = Expected · Columns = Predicted (Run #{activeRun.id})
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-center text-[12px]">
                <thead>
                  <tr className="border-b border-[#EFEFF7] text-[#74768C]">
                    <th className="py-2 text-left font-semibold">Expected \ Pred</th>
                    {activeRun.labels.map((lbl) => (
                      <th key={lbl} className="px-2 py-2 font-semibold">
                        {lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeRun.confusion_matrix.map((row, rIdx) => (
                    <tr key={activeRun.labels[rIdx]} className="border-b border-[#F5F4FA]">
                      <td className="py-2 text-left font-medium text-[#17182B]">
                        {activeRun.labels[rIdx]}
                      </td>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-2 py-2 font-semibold tabular-nums ${
                            rIdx === cIdx && val > 0
                              ? 'rounded bg-emerald-50 text-emerald-700'
                              : val > 0
                                ? 'rounded bg-rose-50 text-rose-700'
                                : 'text-[#C2C3D6]'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-5">
            <h3 className="text-[15px] font-semibold text-[#17182B]">Per-Class Metrics</h3>
            <p className="mt-0.5 text-[12px] text-[#74768C]">
              {runs.length} synthetic benchmark run{runs.length === 1 ? '' : 's'} saved
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#EFEFF7] text-[#74768C]">
                    <th className="py-2 font-semibold">Class</th>
                    <th className="py-2 text-right font-semibold">Supp</th>
                    <th className="py-2 text-right font-semibold">Prec</th>
                    <th className="py-2 text-right font-semibold">Rec</th>
                    <th className="py-2 text-right font-semibold">F1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F4FA]">
                  {activeRun.per_class.map((cls) => (
                    <tr key={cls.label}>
                      <td className="py-2 font-medium text-[#17182B]">{cls.label}</td>
                      <td className="py-2 text-right text-[#74768C] tabular-nums">{cls.support}</td>
                      <td className="py-2 text-right tabular-nums">
                        {(cls.precision * 100).toFixed(0)}%
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {(cls.recall * 100).toFixed(0)}%
                      </td>
                      <td className="py-2 text-right font-semibold text-[#6545E8] tabular-nums">
                        {(cls.f1 * 100).toFixed(0)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <section className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-[#EFEFF7] px-5 py-4">
          <h3 className="text-[15px] font-semibold text-[#17182B]">Synthetic case-by-case results</h3>
          <span className="text-[12px] text-[#74768C]">
            {cases.length > 0 ? `${cases.length} fixtures evaluated` : 'Click Run Benchmark above'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11.5px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                <th className="py-3 pr-3 pl-5">Test ID</th>
                <th className="px-3 py-3">Expected</th>
                <th className="px-3 py-3">Predicted</th>
                <th className="px-3 py-3">Correct</th>
                <th className="py-3 pr-5 pl-3">Matched Rules &amp; Reasoning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F1F9]">
              {cases.length > 0
                ? cases.map((c) => (
                    <tr key={c.fixture_id} className="hover:bg-[#FAF9FE]">
                      <td className="py-3.5 pr-3 pl-5 align-top">
                        <span className="font-mono text-[12px] font-semibold text-[#6545E8]">
                          {c.fixture_id}
                        </span>
                        <div className="mt-0.5 text-[11px] text-[#8E90A6]">
                          {c.fictional_account}
                          {c.age_days !== null ? ` · ${c.age_days}d` : ' · No date'}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <IntentBadge intent={c.expected_label} compact />
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        <IntentBadge intent={c.predicted_label} compact />
                      </td>
                      <td className="px-3 py-3.5 align-top">
                        {c.correct ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" /> Yes
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-rose-700">
                            <XCircle className="h-4 w-4" /> No
                          </span>
                        )}
                      </td>
                      <td className="max-w-[420px] py-3.5 pr-5 pl-3 align-top">
                        <div className="mb-1 flex flex-wrap gap-1">
                          {c.matched_rules.map((r) => (
                            <span
                              key={r}
                              className="rounded bg-[#F2EFFE] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#5B3FD4]"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                        <p className="text-[12.5px] leading-snug text-[#4E5066]">{c.reasoning}</p>
                      </td>
                    </tr>
                  ))
                : evalFixtures.map((fx) => (
                    <tr key={fx.fixture_id} className="hover:bg-[#FAF9FE]">
                      <td className="py-3.5 pr-3 pl-5 font-mono text-[12px] font-semibold text-[#6545E8]">
                        {fx.fixture_id}
                      </td>
                      <td className="px-3 py-3.5">
                        <IntentBadge intent={fx.expected_label} compact />
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-[#8E90A6]">Not run</td>
                      <td className="px-3 py-3.5 text-[12px] text-[#8E90A6]">—</td>
                      <td className="py-3.5 pr-5 pl-3 text-[12.5px] text-[#5D5F75]">
                        {fx.simulated_evidence_text}
                      </td>
                    </tr>
                  ))}
              {!activeRun && evalFixtures.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-[#74768C]">
                    <ShieldAlert className="mx-auto mb-2 h-5 w-5 text-[#989AB0]" />
                    No benchmark fixtures loaded from PostgreSQL.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PageTransition>
  )
}
