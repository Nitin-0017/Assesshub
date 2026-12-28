import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowUpDown,
  ChevronRight,
  Download,
  Filter,
  Search,
  Sparkles,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { StatusBadge } from '../components/ui/StatusBadge'
import { LeadDetailPanel } from '../components/leads/LeadDetailPanel'
import type { IntentLevel, LeadStatus } from '../types'

type IntentFilter = 'All' | IntentLevel
type SortKey = 'intent' | 'company' | 'status'

const INTENT_TABS: IntentFilter[] = ['All', 'Hot', 'Warm', 'Low', 'Needs Review']
const INTENT_RANK: Record<IntentLevel, number> = {
  Hot: 0,
  Warm: 1,
  'Needs Review': 2,
  Low: 3,
}

export function LeadsPage() {
  const { leads, pushToast } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [intentTab, setIntentTab] = useState<IntentFilter>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | LeadStatus>('All')
  const [sortBy, setSortBy] = useState<SortKey>('intent')

  const selectedLeadId = searchParams.get('lead')
  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId],
  )

  // Cmd+K focuses search bar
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
        if (intentTab !== 'All' && lead.intent !== intentTab) return false
        if (statusFilter !== 'All' && lead.status !== statusFilter) return false
        if (q) {
          const hay = `${lead.companyName} ${lead.signalTitle} ${lead.domain} ${lead.suggestedRole}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => {
        if (sortBy === 'intent') return INTENT_RANK[a.intent] - INTENT_RANK[b.intent]
        if (sortBy === 'company') return a.companyName.localeCompare(b.companyName)
        return a.status.localeCompare(b.status)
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
    const headers = [
      'Company',
      'Domain',
      'Signal (Preview)',
      'Intent',
      'Evidence Date',
      'Status',
      'Suggested Role',
    ]
    const rows = filteredLeads.map((l) => [
      l.companyName,
      l.domain,
      `"${l.signalTitle.replace(/"/g, '""')}"`,
      l.intent,
      l.publishedDate,
      l.status,
      `"${l.suggestedRole}"`,
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'assesshub-preview-leads.csv'
    a.click()
    URL.revokeObjectURL(url)
    pushToast({
      title: 'Exported CSV',
      description: `${filteredLeads.length} sample preview records downloaded.`,
      tone: 'success',
    })
  }

  const countFor = (tab: IntentFilter) =>
    tab === 'All' ? leads.length : leads.filter((l) => l.intent === tab).length

  return (
    <PageTransition>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Leads
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Qualified opportunities
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Filter, inspect reasoning, and update status for every discovered signal.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#DDD5FB] bg-[#F4F1FF] px-3 py-1 text-[12px] font-medium text-[#5B3FD4]">
          <Sparkles className="h-3.5 w-3.5" />
          Sample preview records
        </span>
      </div>

      {/* Controls bar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Intent pill tabs */}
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

        {/* Search + Filters + Export */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-[240px] sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#989AB0]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search company, signal..."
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
              onChange={(e) => setStatusFilter(e.target.value as 'All' | LeadStatus)}
              aria-label="Filter by status"
              className="rounded-[10px] border border-[#E9E8F2] bg-white py-2 pr-3 pl-8 text-[12.5px] font-medium text-[#3E4056] transition-colors hover:border-[#D7D5E7] focus:border-[#6545E8] focus:outline-none"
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
              className="rounded-[10px] border border-[#E9E8F2] bg-white py-2 pr-3 pl-8 text-[12.5px] font-medium text-[#3E4056] transition-colors hover:border-[#D7D5E7] focus:border-[#6545E8] focus:outline-none"
            >
              <option value="intent">Sort: Intent</option>
              <option value="company">Sort: Company</option>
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

      {/* Attio-style table */}
      <div className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11.5px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                <th className="py-3 pr-3 pl-5">Company</th>
                <th className="px-3 py-3">Signal</th>
                <th className="px-3 py-3">Intent</th>
                <th className="px-3 py-3">Evidence date</th>
                <th className="px-3 py-3">Status</th>
                <th className="py-3 pr-5 pl-3 text-right">Last updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F1F9]">
              {filteredLeads.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => openLead(lead.id)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openLead(lead.id)
                    }
                  }}
                  className="group cursor-pointer transition-colors hover:bg-[#F8F7FD]"
                >
                  <td className="py-3.5 pr-3 pl-5">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[12px] font-semibold text-white"
                        style={{ backgroundColor: lead.brandTint }}
                      >
                        {lead.companyInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-[#17182B] transition-colors group-hover:text-[#6545E8]">
                          {lead.companyName}
                        </div>
                        <div className="text-[11.5px] text-[#8E90A6]">{lead.domain}</div>
                      </div>
                    </div>
                  </td>

                  <td className="max-w-[290px] px-3 py-3.5">
                    <div className="truncate text-[13.5px] text-[#323449]">
                      {lead.signalTitle}
                    </div>
                    <div className="mt-0.5 truncate text-[11.5px] text-[#8E90A6]">
                      {lead.suggestedRole}
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    <IntentBadge intent={lead.intent} compact />
                  </td>

                  <td className="px-3 py-3.5 text-[12.5px] text-[#5D5F75] whitespace-nowrap">
                    {lead.publishedDate}
                  </td>

                  <td className="px-3 py-3.5">
                    <StatusBadge status={lead.status} />
                  </td>

                  <td className="py-3.5 pr-5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5 text-[12.5px] text-[#74768C]">
                      <span>{lead.lastUpdated}</span>
                      <ChevronRight className="h-4 w-4 text-[#C2C3D6] transition-transform group-hover:translate-x-0.5 group-hover:text-[#6545E8]" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredLeads.length === 0 && (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F1FF] text-[#6545E8]">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-[15px] font-semibold text-[#17182B]">
              No matching preview leads
            </h3>
            <p className="mt-1 max-w-[300px] text-[13px] text-[#74768C]">
              Try clearing your search query or switching intent and status filters.
            </p>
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
          </div>
        )}
      </div>

      {/* Animated slide-in Lead Detail Panel */}
      <LeadDetailPanel lead={selectedLead} onClose={closeLead} />
    </PageTransition>
  )
}
