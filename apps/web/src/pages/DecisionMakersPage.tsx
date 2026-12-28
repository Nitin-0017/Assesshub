import { useCallback, useEffect, useState } from 'react'
import { ExternalLink, Search, ShieldCheck, UserCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PageTransition } from '../components/ui/PageTransition'
import { ApiErrorBanner } from '../components/ui/ApiErrorBanner'
import {
  api,
  type ApiDecisionMaker,
  type ApiDecisionMakerEvidence,
} from '../lib/api'

export function DecisionMakersPage() {
  const { accounts, selectedProductId, pushToast } = useApp()
  const [dms, setDms] = useState<ApiDecisionMaker[]>([])
  const [selectedDm, setSelectedDm] = useState<ApiDecisionMaker | null>(null)
  const [evidence, setEvidence] = useState<ApiDecisionMakerEvidence[]>([])
  const [discoverAccount, setDiscoverAccount] = useState('A04')
  const [discovering, setDiscovering] = useState(false)

  const loadDms = useCallback(async () => {
    try {
      const rows = await api.getDecisionMakers()
      setDms(rows)
    } catch {
      // handled by ApiErrorBanner
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    api
      .getDecisionMakers()
      .then((rows) => {
        if (!cancelled) setDms(rows)
      })
      .catch(() => {
        // handled by ApiErrorBanner
      })
    return () => {
      cancelled = true
    }
  }, [])

  const openEvidence = async (dm: ApiDecisionMaker) => {
    setSelectedDm(dm)
    try {
      const ev = await api.getDecisionMakerEvidence(dm.id)
      setEvidence(ev)
    } catch {
      setEvidence([])
    }
  }

  const handleDiscover = async () => {
    setDiscovering(true)
    try {
      const res = await api.discoverDecisionMakers({
        account_id: discoverAccount,
        product_id: selectedProductId,
      })
      pushToast({
        title: `Discovery complete for ${discoverAccount}`,
        description: res.stop_reason,
        tone: 'info',
      })
      await loadDms()
    } catch (err) {
      pushToast({
        title: 'Discovery failed',
        description: err instanceof Error ? err.message : 'API error',
        tone: 'warning',
      })
    } finally {
      setDiscovering(false)
    }
  }

  const verifiedCount = dms.filter((d) => d.identity_verification_status === 'Verified').length
  const partialCount = dms.filter((d) => d.identity_verification_status === 'Partially Verified').length
  const emailCount = dms.filter((d) => Boolean(d.business_email)).length

  return (
    <PageTransition>
      <ApiErrorBanner />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Decision-Makers
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Public Leadership Intelligence
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Verified public professional roles only. No guessed emails or private scraping.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={discoverAccount}
            onChange={(e) => setDiscoverAccount(e.target.value)}
            className="rounded-[10px] border border-[#E2E0EE] bg-white px-3 py-2 text-[13px] font-medium"
          >
            {accounts.map((a) => (
              <option key={a.account_id} value={a.account_id}>
                {a.account_id} — {a.company_name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={discovering}
            onClick={() => void handleDiscover()}
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-4 py-2 text-[13px] font-semibold text-white shadow-sm disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" />
            {discovering ? 'Searching...' : 'Discover'}
          </button>
        </div>
      </div>

      {/* Metrics */}
      <section className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: 'Candidates stored', value: dms.length },
          { label: 'Verified', value: verifiedCount },
          { label: 'Partially verified', value: partialCount },
          { label: 'Verified public emails', value: emailCount },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)]"
          >
            <div className="text-[12px] font-medium text-[#74768C]">{m.label}</div>
            <div className="mt-2 text-[28px] font-semibold text-[#17182B] tabular-nums">
              {m.value}
            </div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-[14px] border border-[#E9E8F2] bg-white shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#EFEFF7] bg-[#FAFAFD] text-[11px] font-semibold tracking-[0.04em] text-[#74768C] uppercase">
                  <th className="py-3 pr-3 pl-5">Name &amp; Title</th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Verification</th>
                  <th className="py-3 pr-5 pl-3">Public Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F1F9]">
                {dms.map((dm) => (
                  <tr
                    key={dm.id}
                    onClick={() => void openEvidence(dm)}
                    className={`cursor-pointer transition-colors hover:bg-[#F8F7FD] ${
                      selectedDm?.id === dm.id ? 'bg-[#F4F1FF]' : ''
                    }`}
                  >
                    <td className="py-3.5 pr-3 pl-5">
                      <div className="font-semibold text-[#17182B]">{dm.full_name}</div>
                      <div className="text-[12px] text-[#74768C]">
                        {dm.current_title ?? 'Title unverified'}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[#323449]">{dm.company_name}</td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          dm.identity_verification_status === 'Verified'
                            ? 'bg-emerald-50 text-emerald-700'
                            : dm.identity_verification_status === 'Partially Verified'
                              ? 'bg-[#EEF2FF] text-[#4353C6]'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {dm.identity_verification_status}
                      </span>
                    </td>
                    <td className="py-3.5 pr-5 pl-3 text-[12px] text-[#74768C]">
                      {dm.business_email ?? 'No verified public business email'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {dms.length === 0 && (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <UserCheck className="h-8 w-8 text-[#A2A4BC]" />
              <p className="mt-3 text-[14.5px] font-semibold text-[#17182B]">
                No verified decision-makers discovered yet
              </p>
              <p className="mt-1 text-[12.5px] text-[#74768C]">
                Select an account above and click Discover to search approved public sources.
              </p>
            </div>
          )}
        </div>

        <aside className="rounded-[14px] border border-[#E9E8F2] bg-white p-5 shadow-[var(--shadow-card)] lg:col-span-4">
          <div className="mb-3 flex items-center gap-2 text-[14.5px] font-semibold text-[#17182B]">
            <ShieldCheck className="h-4 w-4 text-[#6545E8]" />
            Supporting Evidence
          </div>
          {!selectedDm ? (
            <p className="text-[12.5px] text-[#74768C]">
              Select a decision-maker row to inspect public source evidence.
            </p>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-[#17182B]">{selectedDm.full_name}</div>
                <div className="text-[12px] text-[#74768C]">{selectedDm.current_title}</div>
                <div className="mt-1 text-[11.5px] text-[#8E90A6]">
                  {selectedDm.business_email ?? 'No verified public business email available'}
                </div>
              </div>
              {evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[#ECEBF4] bg-[#FBFBFF] p-3 text-[12px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#6545E8]">{ev.source_tier}</span>
                    <a
                      href={ev.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#5268F5] hover:underline"
                    >
                      Source <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1.5 text-[#3E4056]">{ev.evidence_excerpt}</p>
                  <div className="mt-1 text-[11px] text-[#8E90A6]">
                    Pub date: {ev.publication_date ?? 'Missing'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </PageTransition>
  )
}
