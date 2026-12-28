import { Beaker, CheckCircle2, Clock, FileWarning, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { NumberTicker } from '../components/ui/NumberTicker'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'

export function EvaluationPage() {
  const { evalFixtures, isLoading, apiState } = useApp()

  const hotCount = evalFixtures.filter((s) => s.expected_label.toLowerCase() === 'hot').length
  const warmCount = evalFixtures.filter((s) => s.expected_label.toLowerCase() === 'warm').length
  const missingDateCount = evalFixtures.filter((s) => s.age_days === null).length

  const summaryCards = [
    {
      label: 'Synthetic test fixtures',
      value: evalFixtures.length,
      note: 'From Test Signals sheet',
      icon: Beaker,
      tint: 'bg-[#F2EFFE] text-[#6545E8]',
    },
    {
      label: 'Expected Hot',
      value: hotCount,
      note: 'Direct vendor / tool eval',
      icon: ShieldCheck,
      tint: 'bg-[#FEF2F2] text-[#C9302C]',
    },
    {
      label: 'Expected Warm',
      value: warmCount,
      note: 'Hiring / expansion drives',
      icon: CheckCircle2,
      tint: 'bg-[#FFFBEB] text-[#B96D08]',
    },
    {
      label: 'Missing age / date',
      value: missingDateCount,
      note: 'Must flag Needs review',
      icon: FileWarning,
      tint: 'bg-[#ECFDF5] text-[#0E8A61]',
    },
  ]

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Evaluation
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Qualification benchmark
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Synthetic fixtures served from PostgreSQL (`test_signals`) — strictly isolated from
            live `leads`.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DCD6FA] bg-[#F4F1FF] px-3 py-1 text-[12px] font-medium text-[#5B3FD4]">
          <Beaker className="h-3.5 w-3.5" />
          Synthetic benchmark only
        </span>
      </div>

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)]"
            >
              <div className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${card.tint}`}>
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </div>
              {isLoading ? (
                <div className="skeleton-shimmer mt-4 h-7 w-14 rounded-md" />
              ) : (
                <div className="mt-4 text-[28px] leading-none font-semibold tracking-[-0.03em] text-[#17182B]">
                  {apiState === 'offline' ? '—' : <NumberTicker value={card.value} />}
                </div>
              )}
              <div className="mt-2 text-[13.5px] font-medium text-[#17182B]">{card.label}</div>
              <div className="mt-0.5 text-[12px] text-[#74768C]">{card.note}</div>
            </div>
          )
        })}
      </section>

      <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-[#E9E8F2] bg-white px-4 py-3 text-[13px] text-[#5D5F75] shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-2.5">
          <Clock className="h-4 w-4 shrink-0 text-[#6545E8]" />
          <span>
            <strong className="font-semibold text-[#17182B]">Model run pending:</strong>{' '}
            Classifier-only inputs are exposed at{' '}
            <code className="rounded bg-[#F7F7FC] px-1.5 py-0.5 text-[12px]">
              /api/evaluation/fixtures/inputs
            </code>{' '}
            with expected labels stripped.
          </span>
        </div>
        <span className="hidden rounded-full bg-[#F3F4F8] px-2.5 py-0.5 text-[11.5px] font-medium text-[#565A6E] sm:inline">
          0 / {evalFixtures.length} scored
        </span>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11.5px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                <th className="py-3 pr-3 pl-5">Fixture ID</th>
                <th className="px-3 py-3">Simulated evidence text</th>
                <th className="px-3 py-3">Expected</th>
                <th className="px-3 py-3">Predicted</th>
                <th className="py-3 pr-5 pl-3">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F1F9]">
              {evalFixtures.map((sig) => (
                <tr key={sig.fixture_id} className="transition-colors hover:bg-[#FAF9FE]">
                  <td className="py-3.5 pr-3 pl-5 align-top">
                    <span className="font-mono text-[12px] font-semibold text-[#6545E8]">
                      {sig.fixture_id}
                    </span>
                    <div className="mt-0.5 text-[11px] text-[#8E90A6]">
                      {sig.fictional_account}
                      {sig.age_days !== null ? ` · ${sig.age_days}d` : ' · No date'}
                    </div>
                  </td>

                  <td className="max-w-[380px] px-3 py-3.5 align-top">
                    <p className="text-[13.5px] leading-snug text-[#17182B]">
                      {sig.simulated_evidence_text}
                    </p>
                    <p className="mt-1 text-[12px] text-[#74768C]">{sig.expected_reason}</p>
                  </td>

                  <td className="px-3 py-3.5 align-top">
                    {sig.expected_label.toLowerCase() === 'duplicate' ? (
                      <span className="inline-flex items-center rounded-full border border-[#D8D7E8] bg-[#F3F4F8] px-2.5 py-0.5 text-[11px] font-medium text-[#565A6E]">
                        Duplicate
                      </span>
                    ) : (
                      <IntentBadge intent={sig.expected_label} compact />
                    )}
                  </td>

                  <td className="px-3 py-3.5 align-top">
                    <span className="inline-flex items-center rounded-full border border-dashed border-[#D6D4E6] bg-[#FAFAFD] px-2.5 py-0.5 text-[11.5px] font-medium text-[#8E90A6]">
                      Pending Phase 3
                    </span>
                  </td>

                  <td className="py-3.5 pr-5 pl-3 align-top">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F3F4F8] px-2 py-0.5 text-[11.5px] font-medium text-[#6B6E84]">
                      — Pending
                    </span>
                  </td>
                </tr>
              ))}
              {!isLoading && evalFixtures.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[13px] text-[#74768C]">
                    No fixtures loaded. Run the backend seed script or check API connection.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  )
}
