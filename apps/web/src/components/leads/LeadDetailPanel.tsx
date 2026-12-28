import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { IntentBadge } from '../ui/IntentBadge'
import { useApp } from '../../context/AppContext'
import type { ApiLead } from '../../lib/api'

const ALL_STATUSES = ['New', 'Reviewed', 'Outreach Ready', 'Contacted', 'Archived']

export function LeadDetailPanel({
  lead,
  onClose,
}: {
  lead: ApiLead | null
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
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#101126]/38 backdrop-blur-[2px]"
          />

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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6545E8] to-[#5268F5] text-[14px] font-semibold text-white shadow-sm">
                  {lead.company_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id="lead-detail-title"
                      className="truncate text-[19px] font-semibold tracking-[-0.02em] text-[#17182B]"
                    >
                      {lead.company_name}
                    </h2>
                    <IntentBadge intent={lead.intent_label} compact />
                  </div>
                  <p className="mt-0.5 truncate text-[12.5px] text-[#74768C]">
                    Lead {lead.lead_id}
                    {lead.account_id ? ` · Account ${lead.account_id}` : ''}
                    {lead.product_id ? ` · Product ${lead.product_id}` : ''}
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
              {/* Status selector */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] px-4 py-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                    Lead status (persisted)
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-[#5D5F75]">
                    Updated: {new Date(lead.updated_at).toLocaleString()}
                  </div>
                </div>
                <select
                  value={lead.status}
                  onChange={(e) => void updateLeadStatus(lead.lead_id, e.target.value)}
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

              {/* Event summary & evidence */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <span className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                  Discovered signal
                </span>
                <p className="mt-2 text-[14px] leading-relaxed font-medium text-[#17182B]">
                  {lead.event_summary}
                </p>
                {lead.supporting_evidence_extract && (
                  <blockquote className="mt-3 rounded-lg border-l-2 border-[#6545E8] bg-[#F8F7FC] px-3.5 py-2.5 text-[12.5px] text-[#4E5066]">
                    {lead.supporting_evidence_extract}
                  </blockquote>
                )}

                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#F0EFF7] pt-3 sm:grid-cols-2">
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <Calendar className="h-3.5 w-3.5 text-[#8E90A6]" />
                    <span className="text-[#74768C]">Published:</span>
                    <span className="font-medium text-[#17182B]">
                      {lead.published_date ?? 'Missing date'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[12.5px]">
                    <ExternalLink className="h-3.5 w-3.5 text-[#8E90A6]" />
                    {lead.exact_source_url ? (
                      <a
                        href={lead.exact_source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-[#6545E8] hover:underline"
                      >
                        Open Original Source
                      </a>
                    ) : (
                      <span className="text-[#8E90A6]">No URL attached</span>
                    )}
                  </div>
                </div>

                {(lead.retrieved_date || lead.confidence !== null || lead.missing_evidence.length > 0) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#F0EFF7] pt-3 text-[11.5px]">
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ring-1 ${
                        lead.date_verified
                          ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                          : 'bg-amber-50 text-amber-800 ring-amber-200'
                      }`}
                    >
                      {lead.date_verified ? 'Date verified' : 'Date unverified'}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-medium ring-1 ${
                        lead.classification_eligible
                          ? 'bg-[#EEF2FF] text-[#4353C6] ring-[#C7D2FE]'
                          : 'bg-[#F3F4F8] text-[#565A6E] ring-[#E2E4EC]'
                      }`}
                    >
                      {lead.classification_eligible
                        ? 'Classification eligible'
                        : 'Not eligible (needs verified date)'}
                    </span>
                    {lead.retrieved_date && (
                      <span className="rounded-md bg-[#F7F7FC] px-2 py-0.5 text-[#5D5F75]">
                        Retrieved: {lead.retrieved_date}
                      </span>
                    )}
                    {lead.confidence !== null && (
                      <span className="rounded-md bg-[#F4F1FF] px-2 py-0.5 font-medium text-[#5B3FD4] tabular-nums">
                        Confidence: {Math.round(lead.confidence * 100)}%
                      </span>
                    )}
                    {lead.missing_evidence.map((flag) => (
                      <span
                        key={flag}
                        className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800 ring-1 ring-amber-200"
                      >
                        Missing: {flag}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {/* Why this lead? */}
              <section className="rounded-xl border border-[#DCD6FA] bg-gradient-to-br from-[#F6F3FF] to-[#F1EEFE] p-4">
                <div className="flex items-center gap-2 text-[#5B3FD4]">
                  <Sparkles className="h-4 w-4" />
                  <h4 className="text-[13.5px] font-semibold">Why this lead?</h4>
                </div>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#2F2A56]">
                  {lead.reason}
                </p>
              </section>

              {/* Dedupe fingerprint */}
              <section className="rounded-xl border border-[#EAE8F2] bg-[#FAFAFD] p-3.5">
                <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#565A6E]">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Deterministic event fingerprint
                </div>
                <code className="mt-1.5 block truncate font-mono text-[11px] text-[#74768C]">
                  {lead.event_fingerprint}
                </code>
              </section>

              {/* Buyer role */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2FF] text-[#5268F5]">
                    <UserCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                      Target buyer role
                    </div>
                    <div className="mt-0.5 text-[14px] font-semibold text-[#17182B]">
                      {lead.buyer_role ?? 'Unassigned'}
                    </div>
                    <p className="mt-1 text-[12px] text-[#74768C]">
                      {lead.verified_contact
                        ? `Verified contact: ${lead.verified_contact}`
                        : 'No verified contact enriched.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Outreach draft */}
              <section className="rounded-xl border border-[#E9E8F2] p-4">
                <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[#17182B]">
                  <Mail className="h-4 w-4 text-[#6545E8]" />
                  Outreach draft (approval only)
                </div>
                <div className="rounded-lg bg-[#F7F7FC] p-3">
                  <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-[#5D5F75]">
                    {lead.outreach_draft ?? 'No draft generated yet.'}
                  </p>
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-between border-t border-[#E9E8F2] bg-[#FBFBFF] px-6 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[10px] px-3.5 py-2 text-[13px] font-medium text-[#5D5F75] transition-colors hover:bg-[#EFEFF6] hover:text-[#17182B]"
              >
                Close
              </button>

              <Link
                to={`/outreach?lead=${lead.lead_id}`}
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
