import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpDown,
  ChevronRight,
  Database,
  Download,
  Filter,
  Inbox,
  Search,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LeadDetailPanel } from '../components/leads/LeadDetailPanel'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'

const INTENT_TABS = ['All', 'Hot', 'Warm', 'Low', 'Needs Review', 'Excluded']
type SortKey = 'created_at' | 'company_name' | 'intent_label' | 'status'

export function LeadsPage() {
  const { leads, isLoading, pushToast } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [intentTab, setIntentTab] = useState<string>('All')
  const [statusFilter, setStatusFilter] = useState<string>('All')
  const [sortBy, setSortBy] = useState<SortKey>('created_at')

  const selectedLeadId = searchParams.get('lead')
  const selectedLead = useMemo(
    () => leads.find((l) => l.lead_id === selectedLeadId) ?? null,
    [leads, selectedLeadId],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase()
    return leads
      .filter((lead) => {
        if (intentTab !== 'All' && lead.intent_label.toLowerCase() !== intentTab.toLowerCase()) {
          return false
        }
        if (statusFilter !== 'All' && lead.status.toLowerCase() !== statusFilter.toLowerCase()) {
          return false
        }
        if (q) {
          const hay = `${lead.company_name} ${lead.event_summary} ${lead.buyer_role ?? ''} ${lead.lead_id}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'company_name') return a.company_name.localeCompare(b.company_name)
        if (sortBy === 'intent_label') return a.intent_label.localeCompare(b.intent_label)
        if (sortBy === 'status') return a.status.localeCompare(b.status)
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [leads, query, intentTab, statusFilter, sortBy])

  const openLead = (id: string) => {
    const next = new URLSearchParams(searchParams)
    next.set('lead', id)
    setSearchParams(next)
  }

  const closeLead = () => {
    const next = new URLSearchParams(searchParams)
    next.delete('lead')
    setSearchParams(next)
  }

  const handleExportCsv = () => {
    if (filteredLeads.length === 0) {
      pushToast({
        title: 'Nothing to export',
        description: 'No live leads match the current filter.',
        tone: 'info',
      })
      return
    }
    const headers = [
      'Lead ID',
      'Company',
      'Event Summary',
      'Intent',
      'Published Date',
      'Status',
      'Source URL',
    ]
    const rows = filteredLeads.map((l) => [
      l.lead_id,
      `"${l.company_name.replace(/"/g, '""')}"`,
      `"${l.event_summary.replace(/"/g, '""')}"`,
      l.intent_label,
      l.published_date ?? '',
      l.status,
      l.exact_source_url ?? '',
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'assesshub-live-leads.csv'
    a.click()
    URL.revokeObjectURL(url)
    pushToast({
      title: 'Exported CSV',
      description: `${filteredLeads.length} live lead records downloaded.`,
      tone: 'success',
    })
  }

  const countFor = (tab: string) =>
    tab === 'All'
      ? leads.length
      : leads.filter((l) => l.intent_label.toLowerCase() === tab.toLowerCase()).length

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Leads
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Qualified opportunities
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Live records fetched from PostgreSQL via FastAPI.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DDD5FB] bg-[#F4F1FF] px-3 py-1 text-[12px] font-medium text-[#5B3FD4]">
          <Database className="h-3.5 w-3.5" />
          Live DB pipeline ({leads.length})
        </span>
      </div>

      {/* Controls */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#E9E8F2] bg-white p-1 shadow-[var(--shadow-card)]">
          {INTENT_TABS.map((tab) => {
            const isActive = intentTab === tab
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setIntentTab(tab)}
                className={`relative rounded-[8px] px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  isActive ? 'text-white' : 'text-[#5D5F75] hover:text-[#17182B]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="leadsIntentPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-[8px] bg-[#6545E8] shadow-xs"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <span>{tab}</span>
                  <span
                    className={`rounded-full px-1.5 py-0 text-[10.5px] tabular-nums ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#F3F3F9] text-[#74768C]'
                    }`}
                  >
                    {countFor(tab)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-[240px] sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#989AB0]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, event..."
              className="w-full rounded-[10px] border border-[#E9E8F2] bg-white py-2 pr-12 pl-9 text-[13px] text-[#17182B] placeholder:text-[#989AB0] transition-colors focus:border-[#6545E8] focus:outline-none"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border border-[#E5E4F0] bg-[#F7F7FC] px-1.5 py-0.5 text-[10px] font-medium text-[#74768C] sm:inline">
              ⌘K
            </kbd>
          </div>

          <div className="relative inline-flex items-center">
            <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8E90A6]" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-[10px] border border-[#E9E8F2] bg-white py-2 pr-3 pl-8 text-[12.5px] font-medium text-[#3E4056] focus:border-[#6545E8] focus:outline-none"
            >
              <option value="All">All statuses</option>
              <option value="New">New</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Outreach Ready">Outreach Ready</option>
              <option value="Contacted">Contacted</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div className="relative inline-flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8E90A6]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort leads"
              className="rounded-[10px] border border-[#E9E8F2] bg-white py-2 pr-3 pl-8 text-[12.5px] font-medium text-[#3E4056] focus:border-[#6545E8] focus:outline-none"
            >
              <option value="created_at">Sort: Recent</option>
              <option value="company_name">Sort: Company</option>
              <option value="intent_label">Sort: Intent</option>
              <option value="status">Sort: Status</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E9E8F2] bg-white px-3 py-2 text-[12.5px] font-medium text-[#3E4056] transition-colors hover:border-[#D7D5E7] hover:bg-[#FBFBFF]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11.5px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                <th className="py-3 pr-3 pl-5">Company</th>
                <th className="px-3 py-3">Signal</th>
                <th className="px-3 py-3">Intent</th>
                <th className="px-3 py-3">Published</th>
                <th className="px-3 py-3">Status</th>
                <th className="py-3 pr-5 pl-3 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F1F9]">
              {filteredLeads.map((lead) => (
                <tr
                  key={lead.lead_id}
                  onClick={() => openLead(lead.lead_id)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openLead(lead.lead_id)
                    }
                  }}
                  className="group cursor-pointer transition-colors hover:bg-[#F8F7FD]"
                >
                  <td className="py-3.5 pr-3 pl-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#6545E8] to-[#5268F5] text-[12px] font-semibold text-white">
                        {lead.company_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#17182B] transition-colors group-hover:text-[#6545E8]">
                          {lead.company_name}
                        </div>
                        <div className="text-[11.5px] text-[#8E90A6]">{lead.lead_id}</div>
                      </div>
                    </div>
                  </td>

                  <td className="max-w-[290px] px-3 py-3.5">
                    <div className="truncate text-[13.5px] text-[#323449]">
                      {lead.event_summary}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-[#8E90A6]">
                      {lead.buyer_role ?? 'Role pending'}
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <IntentBadge intent={lead.intent_label} compact />
                  </td>

                  <td className="px-3 py-3.5 text-[12.5px] text-[#5D5F75] whitespace-nowrap">
                    {lead.published_date ?? 'Missing date'}
                  </td>

                  <td className="px-3 py-3.5">
                    <StatusBadge status={lead.status} />
                  </td>

                  <td className="py-3.5 pr-5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5 text-[12.5px] text-[#74768C]">
                      <span>{new Date(lead.updated_at).toLocaleDateString()}</span>
                      <ChevronRight className="h-4 w-4 text-[#C2C3D6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#6545E8]" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isLoading && (
          <div className="space-y-3 p-6">
            <div className="skeleton-shimmer h-10 w-full rounded-lg" />
            <div className="skeleton-shimmer h-10 w-full rounded-lg" />
          </div>
        )}

        {!isLoading && filteredLeads.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F1FF] text-[#6545E8]">
              <Inbox className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-[15px] font-semibold text-[#17182B]">
              {leads.length === 0 ? 'No live leads in database yet' : 'No matching leads'}
            </h3>
            <p className="mt-1 max-w-[360px] text-[13px] text-[#74768C]">
              {leads.length === 0
                ? 'This table shows real PostgreSQL leads only. Synthetic benchmark fixtures (T01–T12) stay on the Evaluation page.'
                : 'Try clearing your search query or adjusting intent and status filters.'}
            </p>
            {leads.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setIntentTab('All')
                  setStatusFilter('All')
                }}
                className="mt-4 rounded-[9px] border border-[#E9E8F2] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#17182B] hover:bg-[#F7F7FC]"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      <LeadDetailPanel lead={selectedLead} onClose={closeLead} />
    </PageTransition>
  )
}
