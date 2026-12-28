import { useMemo, useState } from 'react'
import { Check, Copy, Inbox, Info, Sparkles, UserCircle2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'

export function OutreachPage() {
  const { leads, pushToast } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)

  const paramLeadId = searchParams.get('lead')
  const selectedLead = useMemo(
    () => leads.find((l) => l.lead_id === paramLeadId) ?? leads[0] ?? null,
    [leads, paramLeadId],
  )

  const draftText = selectedLead
    ? draftEdits[selectedLead.lead_id] ??
      selectedLead.outreach_draft ??
      `Hi [${selectedLead.buyer_role ?? 'Hiring Lead'}],\n\nAI outreach generation is scheduled for Phase 3. Use this workspace to edit an approved draft once verified evidence is attached.\n\nBest regards,\n[Your Name]\nAssessHub`
    : ''

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftText)
      setCopied(true)
      pushToast({ title: 'Copied to clipboard', tone: 'success' })
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      pushToast({ title: 'Copy unavailable', tone: 'warning' })
    }
  }

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Outreach
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Make the first move.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Draft-only workspace connected to live PostgreSQL leads.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E9E8F2] bg-white px-3 py-1 text-[12px] font-medium text-[#5D5F75]">
          <Info className="h-3.5 w-3.5 text-[#6545E8]" />
          No AI generation or sending yet
        </span>
      </div>

      {!selectedLead ? (
        <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#DFDDEE] bg-white px-6 py-20 text-center shadow-[var(--shadow-card)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F4F1FF] text-[#6545E8]">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-[16px] font-semibold text-[#17182B]">
            No live leads available for outreach
          </h3>
          <p className="mt-1 max-w-[380px] text-[13px] text-[#74768C]">
            Once verified live leads are created in PostgreSQL (via API or Phase 3 discovery),
            select them here to review and edit outreach drafts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)]">
              <label htmlFor="outreach-lead-select" className="text-[12.5px] font-semibold text-[#17182B]">
                Select live lead
              </label>
              <select
                id="outreach-lead-select"
                value={selectedLead.lead_id}
                onChange={(e) => {
                  const next = new URLSearchParams(searchParams)
                  next.set('lead', e.target.value)
                  setSearchParams(next)
                }}
                className="mt-2 w-full rounded-[10px] border border-[#E2E0EE] bg-white px-3 py-2.5 text-[13.5px] font-medium text-[#17182B] focus:border-[#6545E8] focus:outline-none"
              >
                {leads.map((l) => (
                  <option key={l.lead_id} value={l.lead_id}>
                    {l.company_name} ({l.intent_label})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[14.5px] font-semibold text-[#17182B]">
                  {selectedLead.company_name}
                </div>
                <IntentBadge intent={selectedLead.intent_label} compact />
              </div>
              <p className="text-[12.5px] leading-relaxed text-[#5D5F75]">
                {selectedLead.event_summary}
              </p>
              <div className="flex items-center gap-2 text-[12px] text-[#74768C]">
                <UserCircle2 className="h-4 w-4 text-[#6545E8]" />
                <span>{selectedLead.buyer_role ?? 'Role pending'}</span>
              </div>
            </div>
          </aside>

          <section className="flex flex-col rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
            <div className="mb-4 flex items-center justify-between border-b border-[#F0EFF7] pb-4">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#17182B]">
                <Sparkles className="h-4 w-4 text-[#6545E8]" />
                Draft Editor (approval only)
              </div>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#3E4056] hover:bg-[#F7F7FC]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <textarea
              rows={12}
              value={draftText}
              onChange={(e) =>
                setDraftEdits((prev) => ({ ...prev, [selectedLead.lead_id]: e.target.value }))
              }
              className="w-full flex-1 resize-y rounded-[10px] border border-[#E5E4F0] bg-[#FBFBFF] px-4 py-3.5 text-[14px] leading-relaxed text-[#25273D] focus:border-[#6545E8] focus:bg-white focus:outline-none"
            />
          </section>
        </div>
      )}
    </PageTransition>
  )
}
