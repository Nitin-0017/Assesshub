import { motion } from 'motion/react'
import {
  Activity,
  ArrowRight,
  Building2,
  Database,
  Flame,
  Inbox,
  Radar,
  UserCheck,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { NumberTicker } from '../components/ui/NumberTicker'
import { IntentBadge } from '../components/ui/IntentBadge'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'

const INTENT_CHART_COLORS: Record<string, string> = {
  Hot: '#E05350',
  Warm: '#F0A429',
  'Low intent': '#A4A7BC',
  'Needs review': '#7C5CFF',
}

export function OverviewPage() {
  const navigate = useNavigate()
  const { summary, leads, discoveryRuns, isLoading, apiState } = useApp()

  const metrics = [
    {
      label: 'Accounts seeded',
      value: summary?.accounts_total ?? 0,
      hint: 'Target accounts monitored',
      icon: Building2,
      tint: 'bg-[#F2EFFE] text-[#6545E8]',
    },
    {
      label: 'Live leads',
      value: summary?.leads_total ?? 0,
      hint: 'Discovered opportunities',
      icon: Radar,
      tint: 'bg-[#EEF2FF] text-[#5268F5]',
    },
    {
      label: 'Qualified leads',
      value: summary?.qualified_leads ?? 0,
      hint: 'Hot & Warm intent',
      icon: UserCheck,
      tint: 'bg-[#ECFDF5] text-[#0E8A61]',
    },
    {
      label: 'High-priority',
      value: summary?.hot_leads ?? 0,
      hint: 'Hot intent signals',
      icon: Flame,
      tint: 'bg-[#FEF2F2] text-[#C9302C]',
    },
  ]

  const priorityLeads = [...leads]
    .sort((a, b) => {
      const rank: Record<string, number> = {
        hot: 0,
        warm: 1,
        'needs review': 2,
        'low intent': 3,
      }
      return (rank[a.intent_label.toLowerCase()] ?? 9) - (rank[b.intent_label.toLowerCase()] ?? 9)
    })
    .slice(0, 4)

  const chartData = (summary?.intent_breakdown ?? [])
    .filter((item) => item.count > 0)
    .map((item) => ({
      name: item.name,
      value: item.count,
      color: INTENT_CHART_COLORS[item.name] ?? '#7C5CFF',
    }))

  return (
    <PageTransition>
      <ApiErrorBanner />

      {/* Greeting header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Good afternoon.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Here&apos;s what&apos;s happening with your sales intelligence.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DDD5FB] bg-[#F4F1FF] px-3 py-1 text-[12px] font-medium text-[#5B3FD4]">
          <Database className="h-3.5 w-3.5" />
          Intelligence Workspace
        </span>
      </div>

      {/* Hero banner */}
      <section className="relative mb-6 overflow-hidden rounded-2xl bg-[#111229] px-6 py-9 shadow-[0_14px_40px_-14px_rgba(16,17,38,0.45)] sm:px-10 sm:py-11">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="aurora-blob-a absolute -top-24 -right-12 h-[340px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(101,69,232,0.72)_0%,rgba(82,104,245,0.25)_48%,transparent_72%)] blur-3xl" />
          <div className="aurora-blob-b absolute -bottom-28 left-1/3 h-[300px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(82,104,245,0.52)_0%,rgba(168,85,247,0.18)_52%,transparent_74%)] blur-3xl" />
          <svg
            viewBox="0 0 1200 260"
            preserveAspectRatio="none"
            className="aurora-wave absolute right-0 bottom-0 h-full w-[112%] opacity-25"
          >
            <path
              d="M0,190 C220,120 420,235 660,155 C880,82 1040,175 1200,110 L1200,260 L0,260 Z"
              fill="url(#heroWaveGrad)"
            />
            <defs>
              <linearGradient id="heroWaveGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6545E8" stopOpacity="0.1" />
                <stop offset="50%" stopColor="#6545E8" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#5268F5" stopOpacity="0.4" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1 text-[11.5px] font-medium text-[#D8D4FF] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" />
            AssessHub AI Lead Engine
          </div>

          <h2 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-white sm:text-[34px]">
            Find your next opportunity.
          </h2>
          <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-[#C4C6E3]">
            Turn public hiring signals into evidence-backed sales opportunities.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/discovery')}
              className="group inline-flex items-center gap-2 rounded-[11px] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#17182B] shadow-[0_8px_24px_-8px_rgba(255,255,255,0.4)] transition-colors hover:bg-[#F5F3FF]"
            >
              Run Discovery
              <ArrowRight className="h-4 w-4 text-[#6545E8] transition-transform duration-200 group-hover:translate-x-0.5" />
            </motion.button>

            <Link
              to="/leads"
              className="inline-flex items-center gap-1.5 rounded-[11px] border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-white/[0.12]"
            >
              View leads
            </Link>
          </div>
        </div>
      </section>

      {/* Metrics grid */}
      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, idx) => {
          const Icon = metric.icon
          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.34, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2 }}
              className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)]"
            >
              <div className="flex items-start justify-between">
                <div className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${metric.tint}`}>
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} />
                </div>
                <span className="rounded-md bg-[#F7F7FC] px-2 py-0.5 text-[10.5px] font-medium text-[#74768C]">
                  DB
                </span>
              </div>
              {isLoading ? (
                <div className="skeleton-shimmer mt-4 h-7 w-16 rounded-md" />
              ) : (
                <div className="mt-4 text-[30px] leading-none font-semibold tracking-[-0.03em] text-[#17182B]">
                  {apiState === 'offline' ? '—' : <NumberTicker value={metric.value} />}
                </div>
              )}
              <div className="mt-2 text-[13.5px] font-medium text-[#17182B]">{metric.label}</div>
              <div className="mt-0.5 text-[12px] text-[#74768C]">{metric.hint}</div>
            </motion.div>
          )
        })}
      </section>

      {/* Lower workspace grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Priority opportunities */}
        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#17182B]">
                Priority opportunities
              </h3>
              <p className="mt-0.5 text-[12.5px] text-[#74768C]">
                Evidence-backed opportunities
              </p>
            </div>
            <Link
              to="/leads"
              className="group inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6545E8] transition-colors hover:text-[#5537D4]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3 py-2">
              <div className="skeleton-shimmer h-14 w-full rounded-xl" />
              <div className="skeleton-shimmer h-14 w-full rounded-xl" />
            </div>
          ) : priorityLeads.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DFDDEE] bg-[#FBFBFF] px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F1FF] text-[#6545E8]">
                <Inbox className="h-5 w-5" />
              </div>
              <h4 className="mt-3 text-[14.5px] font-semibold text-[#17182B]">
                No live leads in database yet
              </h4>
              <p className="mt-1 max-w-[340px] text-[12.5px] leading-relaxed text-[#74768C]">
                Synthetic test fixtures (`T01`–`T12`) are kept strictly separate on the Evaluation
                page. Run the intelligence agent to discover relevant opportunities.
              </p>
              <Link
                to="/evaluation"
                className="mt-4 inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#17182B] hover:bg-[#F7F7FC]"
              >
                Inspect benchmark fixtures
                <ArrowRight className="h-3.5 w-3.5 text-[#6545E8]" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#F0EFF7]">
              {priorityLeads.map((lead) => (
                <Link
                  key={lead.lead_id}
                  to={`/leads?lead=${lead.lead_id}`}
                  className="group flex items-center gap-4 py-3.5 transition-colors first:pt-1 last:pb-1"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6545E8] to-[#5268F5] text-[12.5px] font-semibold text-white">
                    {lead.company_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[14px] font-medium text-[#17182B] transition-colors group-hover:text-[#6545E8]">
                        {lead.company_name}
                      </span>
                      <span className="hidden text-[11.5px] text-[#989AB0] sm:inline">
                        {lead.lead_id}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] text-[#74768C]">
                      {lead.event_summary}
                    </p>
                  </div>
                  <IntentBadge intent={lead.intent_label} compact />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Right column: Intent breakdown + Recent runs */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[#17182B]">
              Lead intent breakdown
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#74768C]">
              Live database distribution
            </p>

            {chartData.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#FBFBFF] px-4 py-8 text-center text-[12.5px] text-[#74768C]">
                No live leads scored yet.
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-6">
                <div className="relative h-[136px] w-[136px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={44}
                        outerRadius={62}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[22px] leading-none font-semibold text-[#17182B] tabular-nums">
                      {summary?.leads_total ?? 0}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#74768C]">Leads</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2.5">
                  {chartData.map((item) => {
                    const total = Math.max(summary?.leads_total ?? 0, 1)
                    const pct = Math.round((item.value / total) * 100)
                    return (
                      <div key={item.name} className="flex items-center justify-between text-[13px]">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-[#17182B]">{item.name}</span>
                        </div>
                        <span className="font-medium text-[#74768C] tabular-nums">
                          {item.value}{' '}
                          <span className="text-[11.5px] text-[#989AB0]">({pct}%)</span>
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
            <div className="mb-3.5 flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#6545E8]" />
              <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[#17182B]">
                Recent discovery runs
              </h3>
            </div>

            {discoveryRuns.length === 0 ? (
              <p className="text-[12.5px] text-[#74768C]">
                No runs recorded yet. Create one from the Discovery page to test persistence.
              </p>
            ) : (
              <div className="space-y-3">
                {discoveryRuns.slice(0, 4).map((run) => (
                  <div key={run.id} className="flex items-start gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6545E8]/70" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-medium text-[#17182B]">
                          Run #{run.id} · {run.product_id ?? 'P01'}
                        </p>
                        <span className="shrink-0 rounded bg-[#F3F4F8] px-1.5 py-0.5 text-[10.5px] font-medium text-[#565A6E]">
                          {run.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#74768C]">
                        {run.signals_found} signals · {run.duplicates_skipped} duplicates skipped
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </PageTransition>
  )
}
