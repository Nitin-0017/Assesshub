import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Inbox,
  RefreshCw,
  Save,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { IntentBadge } from '../components/ui/IntentBadge'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import { api, type ApiDecisionMaker, type ApiOutreachDraft } from '../lib/api'

type Channel = 'email' | 'linkedin_note' | 'linkedin_followup'

export function OutreachPage() {
  const { leads, pushToast } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const [channel, setChannel] = useState<Channel>('email')
  const [dms, setDms] = useState<ApiDecisionMaker[]>([])
  const [dmId, setDmId] = useState<number | null>(null)
  const [draft, setDraft] = useState<ApiOutreachDraft | null>(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const paramLeadId = searchParams.get('lead')
  const selectedLead = useMemo(
    () => leads.find((l) => l.lead_id === paramLeadId) ?? leads[0] ?? null,
    [leads, paramLeadId],
  )

  useEffect(() => {
    if (!selectedLead) return
    void api.getDecisionMakers(selectedLead.account_id ?? undefined).then((list) => {
      setDms(list)
      setDmId(list[0]?.id ?? null)
    })
    void api.getOutreachDrafts(selectedLead.lead_id).then((list) => {
      if (list.length > 0) {
        setDraft(list[0])
        setSubject(list[0].subject ?? '')
        setBody(list[0].body)
        setChannel((list[0].channel as Channel) || 'email')
      } else {
        setDraft(null)
        setSubject('')
        setBody('')
      }
    })
  }, [selectedLead])

  const handleGenerate = async () => {
    if (!selectedLead) return
    setLoading(true)
    try {
      const created = await api.generateOutreachDraft({
        lead_id: selectedLead.lead_id,
        decision_maker_id: dmId,
        channel,
        allow_low_intent: selectedLead.intent_label.toLowerCase() === 'low',
      })
      setDraft(created)
      setSubject(created.subject ?? '')
      setBody(created.body)
      pushToast({
        title: `Draft #${created.id} generated`,
        description: `Validation: ${created.validation_status} (${created.generated_by_model})`,
        tone: created.validation_status === 'valid' ? 'success' : 'info',
      })
    } catch (err) {
      pushToast({
        title: 'Cannot generate draft',
        description: err instanceof Error ? err.message : 'Lead not eligible',
        tone: 'warning',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!draft) return
    try {
      const updated = await api.updateOutreachDraft(draft.id, { subject, body })
      setDraft(updated)
      pushToast({ title: 'Draft saved', tone: 'success' })
    } catch (err) {
      pushToast({ title: 'Save failed', description: String(err), tone: 'warning' })
    }
  }

  const handleApprove = async () => {
    if (!draft) return
    const updated = await api.approveOutreachDraft(draft.id)
    setDraft(updated)
    pushToast({ title: 'Draft approved (manual copy only — not sent)', tone: 'success' })
  }

  const handleReject = async () => {
    if (!draft) return
    const updated = await api.rejectOutreachDraft(draft.id)
    setDraft(updated)
    pushToast({ title: 'Draft rejected', tone: 'info' })
  }

  const handleCopy = async () => {
    const full = channel === 'email' && subject ? `Subject: ${subject}\n\n${body}` : body
    await navigator.clipboard.writeText(full)
    setCopied(true)
    pushToast({ title: 'Copied to clipboard (not sent)', tone: 'success' })
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Outreach Studio
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Evidence-Grounded Drafts
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Review, edit, approve, reject, and copy drafts. No emails or messages are sent.
          </p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-[#E9E8F2] bg-white px-3 py-1 text-[12px] font-medium text-[#5D5F75]">
          Draft only · Zero automatic sending
        </span>
      </div>

      {!selectedLead ? (
        <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#DFDDEE] bg-white px-6 py-20 text-center">
          <Inbox className="h-8 w-8 text-[#989AB0]" />
          <p className="mt-3 text-[15px] font-semibold text-[#17182B]">No live leads available</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left panel */}
          <aside className="space-y-4 lg:col-span-3">
            <div className="rounded-[14px] border border-[#E9E8F2] bg-white p-4 shadow-[var(--shadow-card)] space-y-3">
              <div>
                <label className="text-[12px] font-semibold text-[#17182B]">Lead</label>
                <select
                  value={selectedLead.lead_id}
                  onChange={(e) => {
                    const next = new URLSearchParams(searchParams)
                    next.set('lead', e.target.value)
                    setSearchParams(next)
                  }}
                  className="mt-1.5 w-full rounded-[9px] border border-[#E2E0EE] bg-white px-2.5 py-2 text-[12.5px] font-medium"
                >
                  {leads.map((l) => (
                    <option key={l.lead_id} value={l.lead_id}>
                      {l.lead_id} — {l.company_name} ({l.intent_label})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[12px] font-semibold text-[#17182B]">Decision-Maker</label>
                <select
                  value={dmId ?? ''}
                  onChange={(e) => setDmId(e.target.value ? Number(e.target.value) : null)}
                  className="mt-1.5 w-full rounded-[9px] border border-[#E2E0EE] bg-white px-2.5 py-2 text-[12.5px]"
                >
                  <option value="">Role greeting only (no person)</option>
                  {dms.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.full_name} ({d.identity_verification_status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg bg-[#F7F7FC] p-3 text-[12px]">
                <IntentBadge intent={selectedLead.intent_label} compact />
                <p className="mt-2 text-[#4E5066]">{selectedLead.event_summary}</p>
              </div>
            </div>
          </aside>

          {/* Center editor */}
          <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0EFF7] pb-3">
              <div className="flex gap-1 rounded-lg bg-[#F4F3FA] p-1 text-[12px]">
                {(['email', 'linkedin_note', 'linkedin_followup'] as Channel[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(c)}
                    className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                      channel === c ? 'bg-white text-[#6545E8] shadow-xs' : 'text-[#5D5F75]'
                    }`}
                  >
                    {c === 'email' ? 'Email' : c === 'linkedin_note' ? 'LinkedIn Note' : 'Follow-up'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void handleGenerate()}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-3.5 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {draft ? 'Regenerate' : 'Generate Draft'}
              </button>
            </div>

            {channel === 'email' && (
              <div>
                <label className="mb-1 block text-[11.5px] font-medium text-[#74768C]">
                  Subject
                </label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-[9px] border border-[#E5E4F0] bg-[#FBFBFF] px-3 py-2 text-[13.5px] font-medium"
                  placeholder="Subject line..."
                />
              </div>
            )}

            <div>
              <textarea
                rows={11}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Click Generate Draft to create an evidence-grounded message..."
                className="w-full resize-y rounded-[9px] border border-[#E5E4F0] bg-[#FBFBFF] p-3.5 text-[13.5px] leading-relaxed"
              />
              <div className="mt-1 flex justify-between text-[11.5px] text-[#8E90A6] tabular-nums">
                <span>{body.trim().split(/\s+/).filter(Boolean).length} words</span>
                <span>{body.length} chars</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EFF7] pt-3">
              <button
                type="button"
                disabled={!body}
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] px-3 py-1.5 text-[12.5px] font-medium hover:bg-[#F7F7FC] disabled:opacity-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                disabled={!draft}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E9E8F2] px-3 py-1.5 text-[12.5px] font-medium hover:bg-[#F7F7FC] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" /> Save
              </button>
              <button
                type="button"
                disabled={!draft}
                onClick={() => void handleApprove()}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12.5px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </button>
              <button
                type="button"
                disabled={!draft}
                onClick={() => void handleReject()}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12.5px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" /> Reject
              </button>
            </div>
          </section>

          {/* Right evidence & quality panel */}
          <aside className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-3 space-y-4">
            <h3 className="text-[14px] font-semibold text-[#17182B]">Evidence &amp; Quality</h3>
            <div className="space-y-2 text-[12px]">
              <div>
                <span className="text-[#74768C]">Draft status:</span>{' '}
                <strong className="text-[#17182B]">{draft?.draft_status ?? 'None'}</strong>
              </div>
              <div>
                <span className="text-[#74768C]">Validation:</span>{' '}
                <strong className="text-[#6545E8]">{draft?.validation_status ?? '—'}</strong>
              </div>
              <div>
                <span className="text-[#74768C]">Model:</span>{' '}
                <span className="font-mono text-[11px]">{draft?.generated_by_model ?? '—'}</span>
              </div>
            </div>

            {selectedLead.exact_source_url && (
              <a
                href={selectedLead.exact_source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6545E8] hover:underline"
              >
                Open supporting source <ExternalLink className="h-3 w-3" />
              </a>
            )}

            {draft && draft.warnings.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11.5px] text-amber-900">
                <div className="mb-1 font-semibold">Validation warnings</div>
                {draft.warnings.map((w) => (
                  <div key={w}>• {w}</div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}
    </PageTransition>
  )
}
