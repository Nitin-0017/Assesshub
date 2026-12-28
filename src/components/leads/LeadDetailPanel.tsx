import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ExternalLink,
  Mail,
  ShieldAlert,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { IntentBadge } from '../ui/IntentBadge'
import { useApp } from '../../context/AppContext'
import type { LeadRecord, LeadStatus } from '../../types'

const ALL_STATUSES: LeadStatus[] = [
  'New',
  'Reviewed',
  'Outreach Ready',
  'Contacted',
  'Archived',
]

export function LeadDetailPanel({
  lead,
  onClose,
}: {
  lead: LeadRecord | null
  onClose: () => void
}) {
  const { updateLeadStatus } = useApp()

  useEffect(() => {
    if (!lead) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lead, onClose])

  return (
    <AnimatePresence>
      {lead && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-detail-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#101126]/38 backdrop-blur-[2px]"
          />

          {/* Slide-in sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-[600px] flex-col border-l border-[#E9E8F2] bg-white shadow-[var(--shadow-panel)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E9E8F2] px-6 py-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[14px] font-semibold text-white shadow-sm"
                  style={{ backgroundColor: lead.brandTint }}
                >
                  {lead.companyInitials}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="lead-detail-title"
                      className="truncate text-[19px] font-semibold tracking-[-0.02em] text-[#17182B]"
                    >
                      {lead.companyName}
                    </h2>
                    <IntentBadge intent={lead.intent} compact />
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-[#74768C]">
                    {lead.sector} · {lead.domain}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[#8E90A6] transition-colors hover:bg-[#F7F7FC] hover:text-[#17182B]"
                aria-label="Close lead details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Preview disclaimer */}
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-[12px] text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Sample preview record.</strong> No live evidence, verified URL, or
                  real contact details are asserted in Phase 1.
                </span>
              </div>

              {/* Status selector row */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] px-4 py-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                    Lead status
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-[#5D5F75]">
                    Last updated: {lead.lastUpdated}
                  </div>
                </div>
                <select
                  value={lead.status}
                  onChange={(e) => updateLeadStatus(lead.id, e.target.value as LeadStatus)}
                  aria-label="Lead status"
                  className="rounded-[9px] border border-[#DFDDEE] bg-white px-3 py-1.5 text-[13px] font-medium text-[#17182B] transition-colors hover:border-[#6545E8]/50 focus:border-[#6545E8] focus:outline-none"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* Discovered signal */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                    Discovered signal
                  </span>
                  <span className="rounded-md bg-[#F3F4F8] px-2 py-0.5 text-[11px] font-medium text-[#565A6E]">
                    {lead.evidenceType}
                  </span>
                </div>
                <h3 className="mt-2 text-[15px] font-semibold text-[#17182B]">
                  {lead.signalTitle}
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4E5066]">
                  {lead.signalSummary}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#F0EFF7] pt-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <Calendar className="h-3.5 w-3.5 text-[#8E90A6]" />
                    <span className="text-[#74768C]">Published:</span>
                    <span className="font-medium text-[#17182B]">{lead.publishedDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <ExternalLink className="h-3.5 w-3.5 text-[#8E90A6]" />
                    <span className="truncate text-[#74768C]">{lead.evidenceSourceLabel}</span>
                  </div>
                </div>
              </section>

              {/* Why this lead? (subtle violet-tinted card) */}
              <section className="rounded-xl border border-[#DCD6FA] bg-gradient-to-br from-[#F6F3FF] to-[#F1EEFE] p-4">
                <div className="flex items-center gap-2 text-[#5B3FD4]">
                  <Sparkles className="h-4 w-4" />
                  <h4 className="text-[13.5px] font-semibold">Why this lead?</h4>
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#2F2A56]">
                  {lead.whyThisLead}
                </p>

                <div className="mt-3.5 border-t border-[#E2DCFB] pt-3">
                  <div className="mb-1.5 text-[11px] font-semibold tracking-[0.06em] text-[#6B58C2] uppercase">
                    Classification reasoning
                  </div>
                  <ul className="space-y-1.5">
                    {lead.aiReasoning.map((line) => (
                      <li
                        key={line}
                        className="flex items-start gap-2 text-[12.5px] text-[#3F3A68]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6545E8]" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Missing evidence flags */}
              {lead.missingEvidenceFlags.length > 0 && (
                <section className="rounded-xl border border-[#EAE8F2] bg-[#FAFAFD] p-4">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[#565A6E]">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    Evidence gaps to verify in live run
                  </div>
                  <ul className="mt-2 space-y-1">
                    {lead.missingEvidenceFlags.map((flag) => (
                      <li key={flag} className="text-[12.5px] text-[#74768C]">
                        • {flag}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Suggested decision-maker role */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#5268F5]">
                    <UserCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                      Suggested decision-maker role
                    </div>
                    <div className="mt-0.5 text-[14px] font-semibold text-[#17182B]">
                      {lead.suggestedRole}
                    </div>
                    <p className="mt-1 text-[12px] text-[#74768C]">
                      {lead.decisionMakerNote}
                    </p>
                  </div>
                </div>
              </section>

              {/* Outreach preview */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-[#17182B]">
                    <Mail className="h-4 w-4 text-[#6545E8]" />
                    Outreach draft preview
                  </div>
                  <span className="text-[11px] text-[#989AB0]">Local draft</span>
                </div>
                <div className="rounded-lg bg-[#F7F7FC] p-3">
                  <div className="text-[12px] font-medium text-[#17182B]">
                    Subject: {lead.outreachSubject}
                  </div>
                  <p className="mt-2 line-clamp-4 whitespace-pre-line text-[12.5px] leading-relaxed text-[#5D5F75]">
                    {lead.outreachBody}
                  </p>
                </div>
              </section>
            </div>

            {/* Footer actions */}
            <div className="flex shrink-0 items-center justify-between border-t border-[#E9E8F2] bg-[#FBFBFF] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[10px] px-3.5 py-2 text-[13px] font-medium text-[#5D5F75] transition-colors hover:bg-[#EFEFF6] hover:text-[#17182B]"
              >
                Close
              </button>

              <Link
                to={`/outreach?lead=${lead.id}`}
                onClick={onClose}
                className="group inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95"
              >
                Open in Outreach Studio
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
