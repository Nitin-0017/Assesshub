import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  Check,
  Copy,
  Info,
  RefreshCw,
  Sparkles,
  UserCircle2,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'

const ALTERNATE_ANGLES = [
  (company: string, role: string) => ({
    subject: `Quick question on scaling screening at ${company}`,
    body: `Hi [${role}],

Noticed ${company}'s hiring focus on structured, high-volume roles. One pattern we often hear from enterprise TA teams is that candidate screening takes up disproportionate recruiter time before interviews even begin.

AssessHub streamlines early-stage evaluation with role-specific assessments and consistent scorecards—without changing your core ATS workflow.

Worth sending over a 90-second example relevant to banking teams?

Best,
[Your Name]
AssessHub`,
  }),
  (company: string, role: string) => ({
    subject: `Structured hiring evaluations for ${company}`,
    body: `Hi [${role}],

I'm reaching out from AssessHub. For fast-moving recruitment cycles, teams often need a faster way to compare candidates objectively across locations while keeping candidate experience crisp.

We help HR and talent teams run role-calibrated assessments that shorten time-to-shortlist without lowering quality standards.

Would you be open to a brief intro next week?

Warm regards,
[Your Name]
AssessHub Intelligence`,
  }),
]

export function OutreachPage() {
  const { leads, updateLeadDraft, pushToast } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()

  const defaultId = searchParams.get('lead') || leads[0]?.id || ''
  const [selectedId, setSelectedId] = useState(defaultId)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [variantIdx, setVariantIdx] = useState(0)

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedId) ?? leads[0],
    [leads, selectedId],
  )

  useEffect(() => {
    const paramLead = searchParams.get('lead')
    if (paramLead && leads.some((l) => l.id === paramLead)) {
      setSelectedId(paramLead)
    }
  }, [searchParams, leads])

  useEffect(() => {
    if (!selectedLead) return
    setSubject(selectedLead.outreachSubject)
    setBody(selectedLead.outreachBody)
    setCopied(false)
  }, [selectedLead])

  const handleSelectLead = (id: string) => {
    setSelectedId(id)
    const next = new URLSearchParams(searchParams)
    next.set('lead', id)
    setSearchParams(next)
  }

  const handleGenerate = (isRegenerate: boolean) => {
    if (!selectedLead || generating) return
    setGenerating(true)
    setCopied(false)

    window.setTimeout(() => {
      const nextVariant = isRegenerate ? (variantIdx + 1) % ALTERNATE_ANGLES.length : variantIdx
      const draft = ALTERNATE_ANGLES[nextVariant](
        selectedLead.companyName,
        selectedLead.suggestedRole,
      )
      setVariantIdx(nextVariant)
      setSubject(draft.subject)
      setBody(draft.body)
      updateLeadDraft(selectedLead.id, draft.subject, draft.body)
      setGenerating(false)
      pushToast({
        title: isRegenerate ? 'Preview draft regenerated' : 'Preview draft generated',
        description: 'Local template preview only — review before sending.',
        tone: 'info',
      })
    }, 680)
  }

  const handleCopy = async () => {
    const fullText = `Subject: ${subject}\n\n${body}`
    try {
      await navigator.clipboard.writeText(fullText)
      setCopied(true)
      pushToast({
        title: 'Copied to clipboard',
        description: 'Subject line and draft body ready to paste.',
        tone: 'success',
      })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      pushToast({
        title: 'Copy unavailable',
        description: 'Select the draft text manually to copy.',
        tone: 'warning',
      })
    }
  }

  return (
    <PageTransition>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Outreach
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Make the first move.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Draft personalised, evidence-informed messages in a distraction-free workspace.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E9E8F2] bg-white px-3 py-1 text-[12px] font-medium text-[#5D5F75]">
          <Info className="h-3.5 w-3.5 text-[#6545E8]" />
          Local draft only · No email sending
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Lead selection + context */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)]">
            <label htmlFor="outreach-lead-select" className="text-[12.5px] font-semibold text-[#17182B]">
              Select lead
            </label>
            <select
              id="outreach-lead-select"
              value={selectedLead?.id ?? ''}
              onChange={(e) => handleSelectLead(e.target.value)}
              className="mt-2 w-full rounded-[10px] border border-[#E2E0EE] bg-white px-3 py-2.5 text-[13.5px] font-medium text-[#17182B] transition-colors hover:border-[#C8C5DE] focus:border-[#6545E8] focus:outline-none"
            >
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.companyName} ({lead.intent})
                </option>
              ))}
            </select>
          </div>

          {selectedLead && (
            <div className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[12.5px] font-semibold text-white"
                    style={{ backgroundColor: selectedLead.brandTint }}
                  >
                    {selectedLead.companyInitials}
                  </div>
                  <div>
                    <div className="text-[14.5px] font-semibold text-[#17182B]">
                      {selectedLead.companyName}
                    </div>
                    <div className="text-[12px] text-[#74768C]">{selectedLead.domain}</div>
                  </div>
                </div>
                <IntentBadge intent={selectedLead.intent} compact />
              </div>

              <div className="rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] p-3.5">
                <div className="text-[11px] font-semibold tracking-[0.06em] text-[#74768C] uppercase">
                  Research context (preview)
                </div>
                <p className="mt-1.5 text-[13px] font-medium text-[#17182B]">
                  {selectedLead.signalTitle}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#5D5F75]">
                  {selectedLead.whyThisLead}
                </p>
              </div>

              <div className="flex items-center gap-2.5 text-[12.5px] text-[#5D5F75]">
                <UserCircle2 className="h-4 w-4 shrink-0 text-[#6545E8]" />
                <span>
                  Target role:{' '}
                  <strong className="font-medium text-[#17182B]">
                    {selectedLead.suggestedRole}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* Right: Distraction-free composer */}
        <section className="flex flex-col rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EFF7] pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#6545E8]" />
              <span className="text-[14px] font-semibold text-[#17182B]">
                Email Draft Studio
              </span>
              <span className="rounded-md bg-[#F4F1FF] px-2 py-0.5 text-[11px] font-medium text-[#5B3FD4]">
                Preview template
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerate(false)}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate
              </button>

              <button
                type="button"
                disabled={generating}
                onClick={() => handleGenerate(true)}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] bg-white px-3 py-2 text-[12.5px] font-medium text-[#3E4056] transition-colors hover:bg-[#F7F7FC] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
                Regenerate
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] bg-white px-3 py-2 text-[12.5px] font-medium text-[#3E4056] transition-colors hover:bg-[#F7F7FC]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copied ? (
                    <motion.span
                      key="copied"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.7, opacity: 0 }}
                      className="inline-flex items-center gap-1.5 text-emerald-600"
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      Copied
                    </motion.span>
                  ) : (
                    <motion.span
                      key="copy"
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.85, opacity: 0 }}
                      className="inline-flex items-center gap-1.5"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </div>

          {generating ? (
            <div className="space-y-4 py-4" aria-label="Generating preview draft">
              <div className="skeleton-shimmer h-10 w-2/3 rounded-lg" />
              <div className="space-y-2.5 pt-2">
                <div className="skeleton-shimmer h-4 w-full rounded" />
                <div className="skeleton-shimmer h-4 w-11/12 rounded" />
                <div className="skeleton-shimmer h-4 w-4/5 rounded" />
                <div className="skeleton-shimmer h-4 w-full rounded" />
                <div className="skeleton-shimmer h-4 w-3/4 rounded" />
              </div>
            </div>
          ) : (
            <motion.div
              key={`${selectedLead?.id}-${variantIdx}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-1 flex-col space-y-4"
            >
              <div>
                <label
                  htmlFor="outreach-subject"
                  className="mb-1.5 block text-[12px] font-medium text-[#74768C]"
                >
                  Subject line
                </label>
                <input
                  id="outreach-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value)
                    if (selectedLead) updateLeadDraft(selectedLead.id, e.target.value, body)
                  }}
                  className="w-full rounded-[10px] border border-[#E5E4F0] bg-[#FBFBFF] px-3.5 py-2.5 text-[14px] font-medium text-[#17182B] transition-colors focus:border-[#6545E8] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-1 flex-col">
                <label
                  htmlFor="outreach-body"
                  className="mb-1.5 block text-[12px] font-medium text-[#74768C]"
                >
                  Message body
                </label>
                <textarea
                  id="outreach-body"
                  value={body}
                  rows={12}
                  onChange={(e) => {
                    setBody(e.target.value)
                    if (selectedLead) updateLeadDraft(selectedLead.id, subject, e.target.value)
                  }}
                  className="w-full flex-1 resize-y rounded-[10px] border border-[#E5E4F0] bg-[#FBFBFF] px-4 py-3.5 text-[14px] leading-relaxed text-[#25273D] transition-colors focus:border-[#6545E8] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between text-[12px] text-[#8E90A6]">
                <span>Edits are saved locally in this browser session.</span>
                <span className="tabular-nums">{body.trim().split(/\s+/).filter(Boolean).length} words</span>
              </div>
            </motion.div>
          )}
        </section>
      </div>
    </PageTransition>
  )
}
