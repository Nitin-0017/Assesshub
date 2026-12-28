import { useEffect, useState } from 'react'
import {
  Beaker,
  CheckCircle2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { NumberTicker } from '../components/ui/NumberTicker'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import { api, type ApiBenchmarkCase, type ApiBenchmarkRun } from '../lib/api'

export function EvaluationPage() {
  const { evalFixtures, pushToast } = useApp()
  const [runs, setRuns] = useState<ApiBenchmarkRun[]>([])
  const [activeRun, setActiveRun] = useState<ApiBenchmarkRun | null>(null)
  const [cases, setCases] = useState<ApiBenchmarkCase[]>([])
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
  }, [])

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
            Evaluation
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            T01–T12 Benchmark Evaluation
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Deterministic evaluation over synthetic workbook fixtures — strictly separate from live
            PostgreSQL leads.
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

      {/* Separation notice */}
      <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-[#DCD6FA] bg-[#F4F1FF] px-4 py-3 text-[12.5px] text-[#4C34B5]">
        <Beaker className="h-4 w-4 shrink-0" />
        <span>
          <strong>Synthetic benchmark data only:</strong> Evaluated deterministically from{' '}
          <code>test_signals</code> ({evalFixtures.length} fixtures). Never merged into live leads.
          Benchmark accuracy does not guarantee real-world accuracy.
        </span>
      </div>

      {/* Metrics cards */}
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
          {/* Confusion Matrix */}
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

          {/* Per-class table */}
          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-5">
            <h3 className="text-[15px] font-semibold text-[#17182B]">Per-Class Metrics</h3>
            <p className="mt-0.5 text-[12px] text-[#74768C]">
              Precision, Recall, F1, and Support ({runs.length} run{runs.length === 1 ? '' : 's'} saved)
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

      {/* Case-by-case table */}
      <section className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between border-b border-[#EFEFF7] px-5 py-4">
          <h3 className="text-[15px] font-semibold text-[#17182B]">Case-by-case results</h3>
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
