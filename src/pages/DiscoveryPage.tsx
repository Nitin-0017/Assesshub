import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { useApp } from '../context/AppContext'
import { ASSESSHUB_USE_CASES } from '../data/sampleData'
import { PageTransition } from '../components/ui/PageTransition'
import { AIOrb } from '../components/ui/AIOrb'
import type { TargetCompany } from '../types'

type RunState = 'idle' | 'running' | 'complete'

const WORKFLOW_STAGES = [
  { key: 'parse', label: 'Validate target list' },
  { key: 'scan', label: 'Public source scan (simulated)' },
  { key: 'qualify', label: 'Intent classification preview' },
  { key: 'dedupe', label: 'Duplicate detection check' },
]

export function DiscoveryPage() {
  const {
    companies,
    setCompanies,
    uploadedFileName,
    useCaseId,
    setUseCaseId,
    leads,
    recordSimulatedRun,
    simulationRuns,
    pushToast,
  } = useApp()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const [runState, setRunState] = useState<RunState>('idle')
  const [processedIndex, setProcessedIndex] = useState<number>(0)
  const [stageIndex, setStageIndex] = useState<number>(0)
  const [lastDuplicateCount, setLastDuplicateCount] = useState<number>(0)
  const [lastSignalCount, setLastSignalCount] = useState<number>(0)

  const activeUseCase =
    ASSESSHUB_USE_CASES.find((uc) => uc.id === useCaseId) ?? ASSESSHUB_USE_CASES[0]

  const parseUploadedFile = async (file: File) => {
    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data, { type: 'array' })
      // Prefer a Targets/Accounts/Companies worksheet if present (e.g., AssessHub starter pack)
      const preferredSheetName =
        workbook.SheetNames.find((name) =>
          ['target', 'account', 'compan'].some((kw) => name.toLowerCase().includes(kw)),
        ) ?? workbook.SheetNames[0]
      const sheet = workbook.Sheets[preferredSheetName]
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })

      if (!matrix.length) {
        pushToast({
          title: 'Empty spreadsheet',
          description: `No rows were found in "${preferredSheetName}".`,
          tone: 'warning',
        })
        return
      }

      // Auto-detect header row within the first 10 rows (starter pack uses row 5)
      const headerRowIdx = matrix.findIndex(
        (row, idx) =>
          idx < 10 &&
          Array.isArray(row) &&
          row.some((cell) => {
            const label = String(cell ?? '').trim().toLowerCase()
            return (
              label === 'company' ||
              label === 'company name' ||
              label === 'account' ||
              label === 'organization' ||
              label === 'organisation'
            )
          }),
      )

      const resolvedHeaderIdx = headerRowIdx >= 0 ? headerRowIdx : 0
      const headerCells = (matrix[resolvedHeaderIdx] ?? []).map((c) => String(c ?? '').trim())

      const findCol = (patterns: string[]) =>
        headerCells.findIndex((h) => patterns.some((p) => h.toLowerCase().includes(p)))

      const nameCol = findCol(['company', 'account name', 'organisation', 'organization', 'name'])
      const idCol = findCol(['account id', 'id'])
      const sectorCol = findCol(['sector', 'industry'])
      const roleCol = findCol(['target role', 'buyer role', 'role', 'size', 'employee'])
      const anglesCol = findCol(['research angle', 'notes', 'angle'])
      const urlCol = findCol(['career source', 'official career', 'website', 'domain', 'url'])
      const regionCol = findCol(['region', 'country', 'city', 'location'])

      const parsed: TargetCompany[] = []
      for (let r = resolvedHeaderIdx + 1; r < matrix.length && parsed.length < 50; r += 1) {
        const row = matrix[r]
        if (!Array.isArray(row)) continue

        const cellAt = (col: number) => (col >= 0 ? String(row[col] ?? '').trim() : '')
        const name = nameCol >= 0 ? cellAt(nameCol) : cellAt(0)
        if (!name) continue

        const rawUrl = cellAt(urlCol)
        let domain = 'pending-lookup'
        let officialCareerUrl: string | undefined
        if (rawUrl) {
          if (/^https?:\/\//i.test(rawUrl)) {
            officialCareerUrl = rawUrl
            try {
              domain = new URL(rawUrl).hostname.replace(/^www\./i, '')
            } catch {
              domain = rawUrl
            }
          } else {
            domain = rawUrl
          }
        }

        parsed.push({
          id: `upload-${r}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          accountId: cellAt(idCol) || undefined,
          name,
          sector: cellAt(sectorCol) || 'Uploaded account',
          domain,
          officialCareerUrl,
          region: cellAt(regionCol) || 'India',
          sizeBand: cellAt(roleCol) || 'TA Head / HR',
          researchAngles: cellAt(anglesCol) || undefined,
          source: 'uploaded',
        })
      }

      if (!parsed.length) {
        pushToast({
          title: 'Could not read company names',
          description: `Include a Company column in "${preferredSheetName}".`,
          tone: 'warning',
        })
        return
      }

      setCompanies(parsed, file.name)
      setRunState('idle')
      setProcessedIndex(0)
      pushToast({
        title: `Imported ${parsed.length} target accounts`,
        description: `Parsed from "${preferredSheetName}" (row ${resolvedHeaderIdx + 1} headers).`,
        tone: 'success',
      })
    } catch {
      pushToast({
        title: 'File import failed',
        description: 'Please upload a valid .xlsx, .xls, or .csv file.',
        tone: 'warning',
      })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      void parseUploadedFile(file)
    }
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void parseUploadedFile(file)
    }
  }

  // Simulated interactive preview progression
  useEffect(() => {
    if (runState !== 'running') return

    const total = Math.max(companies.length, 1)
    const timer = window.setInterval(() => {
      setProcessedIndex((prev) => {
        const next = prev + 1
        const pct = next / total
        if (pct < 0.2) setStageIndex(0)
        else if (pct < 0.6) setStageIndex(1)
        else if (pct < 0.85) setStageIndex(2)
        else setStageIndex(3)

        if (next >= total) {
          window.clearInterval(timer)
          setRunState('complete')
          const matchedPreview = Math.min(leads.length, total)
          const dupes = simulationRuns > 0 ? matchedPreview : 0
          setLastSignalCount(simulationRuns > 0 ? 0 : matchedPreview)
          setLastDuplicateCount(dupes)
          recordSimulatedRun(simulationRuns > 0 ? 0 : matchedPreview, dupes)
          pushToast({
            title: 'Simulated preview finished',
            description:
              simulationRuns > 0
                ? `${dupes} duplicate preview records skipped automatically.`
                : 'No live web search performed — preview state ready.',
            tone: 'info',
          })
          return total
        }
        return next
      })
    }, 520)

    return () => window.clearInterval(timer)
  }, [runState, companies.length, leads.length, simulationRuns, recordSimulatedRun, pushToast])

  const startSimulation = () => {
    setProcessedIndex(0)
    setStageIndex(0)
    setRunState('running')
  }

  const resetSimulation = () => {
    setRunState('idle')
    setProcessedIndex(0)
    setStageIndex(0)
  }

  const currentCompany =
    runState === 'running'
      ? companies[Math.min(processedIndex, companies.length - 1)]
      : runState === 'complete'
        ? companies[companies.length - 1]
        : null

  const progressPct =
    runState === 'complete'
      ? 100
      : companies.length
        ? Math.round((processedIndex / companies.length) * 100)
        : 0

  const stepActive = runState === 'idle' ? 1 : runState === 'running' ? 2 : 3

  return (
    <PageTransition>
      {/* Page header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6545E8] uppercase">
            Discovery
          </p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.025em] text-[#17182B] sm:text-[28px]">
            Discover opportunities.
          </h1>
          <p className="mt-1 text-[14.5px] text-[#74768C]">
            Let AI research your target accounts and uncover relevant hiring signals.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[12px] font-medium text-amber-800">
          <Info className="h-3.5 w-3.5" />
          Interactive preview · Backend AI not connected yet
        </span>
      </div>

      {/* 3-step horizontal stepper */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-[14px] border border-[#E9E8F2] bg-white px-5 py-3.5 shadow-[var(--shadow-card)]">
        {[
          { num: 1, label: 'Upload & Configure' },
          { num: 2, label: 'AI Research (Simulated)' },
          { num: 3, label: 'Review Results' },
        ].map((step, idx) => {
          const isDone = stepActive > step.num
          const isCurrent = stepActive === step.num
          return (
            <div key={step.num} className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11.5px] font-semibold transition-colors ${
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                        ? 'bg-[#6545E8] text-white'
                        : 'bg-[#EFEFF6] text-[#74768C]'
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : step.num}
                </span>
                <span
                  className={`text-[13px] font-medium ${
                    isCurrent ? 'text-[#17182B]' : 'text-[#74768C]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < 2 && <div className="hidden h-px w-8 bg-[#E9E8F2] sm:block md:w-14" />}
            </div>
          )
        })}
      </div>

      {/* Configuration row */}
      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload + Use case + CTA */}
        <section className="rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)] lg:col-span-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Excel Upload */}
            <div>
              <label className="text-[13px] font-semibold text-[#17182B]">
                Target companies (.xlsx / .csv)
              </label>
              <p className="mt-0.5 text-[12px] text-[#74768C]">
                Drop your starter Excel pack to replace the sample accounts.
              </p>

              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center transition-colors ${
                  dragActive
                    ? 'border-[#6545E8] bg-[#F4F1FF]'
                    : 'border-[#D5D3E6] bg-[#FBFBFF] hover:border-[#6545E8]/60'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#5268F5]">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <p className="mt-2.5 max-w-full truncate text-[13px] font-medium text-[#17182B]">
                  {uploadedFileName}
                </p>
                <p className="mt-0.5 text-[11.5px] text-[#74768C]">
                  {companies.length} target accounts loaded
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-[9px] border border-[#E2E0EE] bg-white px-3 py-1.5 text-[12px] font-medium text-[#17182B] transition-colors hover:border-[#6545E8]/50 hover:text-[#6545E8]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Replace file
                </button>
              </div>
            </div>

            {/* Use case selector */}
            <div className="flex flex-col">
              <label htmlFor="use-case-select" className="text-[13px] font-semibold text-[#17182B]">
                AssessHub use case
              </label>
              <p className="mt-0.5 text-[12px] text-[#74768C]">
                Guides which hiring and HR signals are prioritised.
              </p>

              <select
                id="use-case-select"
                value={useCaseId}
                onChange={(e) => setUseCaseId(e.target.value)}
                className="mt-3 rounded-[10px] border border-[#E2E0EE] bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-[#17182B] transition-colors hover:border-[#C8C5DE] focus:border-[#6545E8] focus:outline-none"
              >
                {ASSESSHUB_USE_CASES.map((uc) => (
                  <option key={uc.id} value={uc.id}>
                    {uc.title} — {uc.subtitle}
                  </option>
                ))}
              </select>

              <div className="mt-3 flex-1 rounded-xl border border-[#ECEAF6] bg-[#F8F7FC] p-3.5">
                <p className="text-[12.5px] leading-relaxed text-[#4E5066]">
                  {activeUseCase.description}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {activeUseCase.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#6545E8] ring-1 ring-[#E4E0F5]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0EFF7] pt-5">
            <div className="text-[12.5px] text-[#74768C]">
              Ready to preview workflow across{' '}
              <span className="font-semibold text-[#17182B]">{companies.length}</span> accounts.
            </div>

            <div className="flex items-center gap-2.5">
              {runState !== 'idle' && (
                <button
                  type="button"
                  onClick={resetSimulation}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E9E8F2] bg-white px-3.5 py-2.5 text-[13px] font-medium text-[#5D5F75] transition-colors hover:bg-[#F7F7FC] hover:text-[#17182B]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}

              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                disabled={runState === 'running'}
                onClick={startSimulation}
                className="inline-flex items-center gap-2 rounded-[10px] bg-gradient-to-r from-[#6545E8] to-[#5268F5] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_8px_22px_-8px_rgba(101,69,232,0.75)] transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-65"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {runState === 'running'
                  ? 'Running preview...'
                  : runState === 'complete'
                    ? 'Re-run Preview (Test Dedupe)'
                    : 'Run Discovery Preview'}
              </motion.button>
            </div>
          </div>
        </section>

        {/* Right: How it works */}
        <aside className="rounded-[14px] border border-[#E3DFF8] bg-gradient-to-br from-[#F6F4FF] via-[#F2F3FE] to-white p-6 shadow-[var(--shadow-card)] lg:col-span-4">
          <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#17182B]">
            How it works
          </h3>
          <p className="mt-1 text-[12.5px] text-[#666882]">
            Designed to keep every lead evidence-backed and auditable.
          </p>

          <ul className="mt-5 space-y-3.5">
            {[
              { icon: Search, text: 'Search approved public sources for hiring signals' },
              { icon: FileSpreadsheet, text: 'Capture source URL and publication date' },
              { icon: Sparkles, text: 'Qualify as Hot, Warm, Low, or Needs Review' },
              { icon: ShieldCheck, text: 'Deduplicate accounts on every re-run' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <li key={item.text} className="flex items-start gap-3 text-[13px] text-[#3E4056]">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white text-[#6545E8] shadow-xs ring-1 ring-[#E4E0F5]">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="leading-snug">{item.text}</span>
                </li>
              )
            })}
          </ul>
        </aside>
      </div>

      {/* Imported company list */}
      <section className="mb-6 rounded-[14px] border border-[#E9E8F2] bg-white p-6 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#6545E8]" />
            <h3 className="text-[15px] font-semibold text-[#17182B]">
              Imported target accounts
            </h3>
            <span className="rounded-full bg-[#F2EFFE] px-2 py-0.5 text-[11px] font-semibold text-[#6545E8] tabular-nums">
              {companies.length}
            </span>
          </div>
          <span className="text-[12px] text-[#74768C]">
            {companies[0]?.source === 'uploaded' ? 'Local Excel import' : 'Sample preview list'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {companies.map((company, idx) => {
            const isDone = runState === 'complete' || (runState === 'running' && idx < processedIndex)
            const isProcessing = runState === 'running' && idx === processedIndex
            return (
              <div
                key={company.id}
                className={`flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2.5 text-[12.5px] transition-colors ${
                  isProcessing
                    ? 'border-[#6545E8] bg-[#F4F1FF] text-[#17182B]'
                    : isDone
                      ? 'border-emerald-200 bg-emerald-50/50 text-[#17182B]'
                      : 'border-[#ECEBF4] bg-[#FBFBFF] text-[#35374C]'
                }`}
              >
                <span className="truncate font-medium">{company.name}</span>
                {isDone && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                )}
                {isProcessing && (
                  <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#6545E8]" />
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* AI Research Workspace Preview (Dark ambient canvas with Orb) */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F1024] via-[#13132E] to-[#1A1638] p-6 text-white shadow-[0_18px_48px_-18px_rgba(16,17,38,0.6)] sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-[#6545E8]/25 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center justify-between gap-8 lg:flex-row">
          {/* Left: AI Orb + live status */}
          <div className="flex flex-col items-center gap-4 sm:flex-row lg:w-[46%]">
            <AIOrb active={runState === 'running'} size="sm" />
            <div className="text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-[#CFC8FF]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    runState === 'running'
                      ? 'animate-pulse bg-emerald-400'
                      : runState === 'complete'
                        ? 'bg-emerald-400'
                        : 'bg-amber-400'
                  }`}
                />
                {runState === 'idle'
                  ? 'Standby · Simulated preview'
                  : runState === 'running'
                    ? 'Simulating workflow...'
                    : 'Preview complete'}
              </span>

              <h3 className="mt-2.5 text-[20px] font-semibold tracking-[-0.02em] text-white">
                {runState === 'idle'
                  ? 'AI Research Workspace'
                  : runState === 'running'
                    ? `Scanning ${currentCompany?.name ?? 'accounts'}...`
                    : 'Simulation finished'}
              </h3>

              <p className="mt-1 max-w-[300px] text-[13px] leading-relaxed text-[#A8ABD0]">
                {runState === 'idle'
                  ? 'Start the interactive preview to inspect orbital research progress, stages, and duplicate handling.'
                  : runState === 'running'
                    ? 'Stepping through mock source checks locally. No external sites are queried.'
                    : simulationRuns > 1
                      ? `Re-run complete: ${lastDuplicateCount} existing preview records deduplicated with 0 duplicates created.`
                      : `Matched ${lastSignalCount} sample preview records for review in the Leads workspace.`}
              </p>

              <AnimatePresence>
                {runState === 'complete' && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3.5"
                  >
                    <Link
                      to="/leads"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/12 px-3.5 py-1.5 text-[12.5px] font-medium text-white ring-1 ring-white/15 transition-colors hover:bg-white/20"
                    >
                      Inspect preview leads
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right: Progress, stats, workflow stages */}
          <div className="w-full flex-1 space-y-5 lg:max-w-[520px]">
            {/* Progress bar */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="text-[#B8BBE0]">Research progress (simulated)</span>
                <span className="font-semibold text-white tabular-nums">{progressPct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#6545E8] to-[#5268F5]"
                />
              </div>
            </div>

            {/* Compact telemetry row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: 'Completed',
                  value: `${processedIndex}/${companies.length}`,
                },
                {
                  label: 'Preview signals',
                  value: runState === 'complete' ? String(leads.length) : '—',
                },
                {
                  label: 'Duplicates skipped',
                  value: runState === 'complete' ? String(lastDuplicateCount) : '—',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3"
                >
                  <div className="text-[11px] text-[#9A9DC2]">{stat.label}</div>
                  <div className="mt-1 text-[18px] font-semibold text-white tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Workflow stages */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const isDone =
                  runState === 'complete' || (runState === 'running' && idx < stageIndex)
                const isCurrent = runState === 'running' && idx === stageIndex
                return (
                  <div
                    key={stage.key}
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] transition-colors ${
                      isDone
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100'
                        : isCurrent
                          ? 'border-[#8B5CF6]/60 bg-[#6545E8]/20 text-white'
                          : 'border-white/8 bg-white/[0.03] text-[#9A9DC2]'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : (
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          isCurrent ? 'animate-pulse bg-[#A78BFA]' : 'bg-white/25'
                        }`}
                      />
                    )}
                    <span className="truncate">{stage.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  )
}
