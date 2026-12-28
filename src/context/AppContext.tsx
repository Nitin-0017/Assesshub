import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  ASSESSHUB_USE_CASES,
  INITIAL_ACTIVITY_LOG,
  SAMPLE_PREVIEW_LEADS,
  SAMPLE_TARGET_COMPANIES,
  SYNTHETIC_EVAL_SIGNALS,
} from '../data/sampleData'
import type {
  DiscoveryActivityItem,
  LeadRecord,
  LeadStatus,
  SyntheticEvalSignal,
  TargetCompany,
  ToastMessage,
} from '../types'

interface AppContextValue {
  companies: TargetCompany[]
  setCompanies: (list: TargetCompany[], fileName?: string) => void
  uploadedFileName: string
  useCaseId: string
  setUseCaseId: (id: string) => void
  leads: LeadRecord[]
  updateLeadStatus: (leadId: string, status: LeadStatus) => void
  updateLeadDraft: (leadId: string, subject: string, body: string) => void
  evalSignals: SyntheticEvalSignal[]
  activityLog: DiscoveryActivityItem[]
  recordSimulatedRun: (newCount: number, duplicateCount: number) => void
  simulationRuns: number
  lastSimulationAt: string | null
  toasts: ToastMessage[]
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
  resetSampleData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [companies, setCompaniesState] = useState<TargetCompany[]>(SAMPLE_TARGET_COMPANIES)
  const [uploadedFileName, setUploadedFileName] = useState<string>(
    'AssessHub_Project_1_Starter_Data_Pack.xlsx',
  )
  const [useCaseId, setUseCaseId] = useState<string>(ASSESSHUB_USE_CASES[0].id)
  const [leads, setLeads] = useState<LeadRecord[]>(SAMPLE_PREVIEW_LEADS)
  const [evalSignals] = useState<SyntheticEvalSignal[]>(SYNTHETIC_EVAL_SIGNALS)
  const [activityLog, setActivityLog] = useState<DiscoveryActivityItem[]>(INITIAL_ACTIVITY_LOG)
  const [simulationRuns, setSimulationRuns] = useState<number>(0)
  const [lastSimulationAt, setLastSimulationAt] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3600)
    },
    [],
  )

  const setCompanies = useCallback(
    (list: TargetCompany[], fileName?: string) => {
      setCompaniesState(list)
      if (fileName) {
        setUploadedFileName(fileName)
      }
      setActivityLog((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Imported ${list.length} target accounts`,
          detail: fileName
            ? `Parsed from ${fileName} (local browser import).`
            : 'Updated active target company list.',
          timestamp: 'Just now',
          kind: 'config',
        },
        ...prev,
      ])
    },
    [],
  )

  const updateLeadStatus = useCallback(
    (leadId: string, status: LeadStatus) => {
      let companyName = ''
      setLeads((prev) =>
        prev.map((lead) => {
          if (lead.id !== leadId) return lead
          companyName = lead.companyName
          return { ...lead, status, lastUpdated: 'Just now' }
        }),
      )
      setActivityLog((prev) => [
        {
          id: `act-${Date.now()}`,
          title: `Status updated to ${status}`,
          detail: companyName ? `${companyName} preview record updated.` : 'Lead status changed.',
          timestamp: 'Just now',
          kind: 'review',
        },
        ...prev,
      ])
      pushToast({
        title: 'Status updated',
        description: companyName ? `${companyName} marked as ${status}.` : `Marked as ${status}.`,
        tone: 'success',
      })
    },
    [pushToast],
  )

  const updateLeadDraft = useCallback((leadId: string, subject: string, body: string) => {
    setLeads((prev) =>
      prev.map((lead) =>
        lead.id === leadId
          ? {
              ...lead,
              outreachSubject: subject,
              outreachBody: body,
              status: lead.status === 'New' ? 'Outreach Ready' : lead.status,
              lastUpdated: 'Draft edited',
            }
          : lead,
      ),
    )
  }, [])

  const recordSimulatedRun = useCallback((newCount: number, duplicateCount: number) => {
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    setSimulationRuns((prev) => prev + 1)
    setLastSimulationAt(timeLabel)
    setActivityLog((prev) => [
      {
        id: `act-${Date.now()}`,
        title: 'Simulated discovery preview completed',
        detail: `${newCount} preview signals matched · ${duplicateCount} duplicate accounts deduplicated.`,
        timestamp: timeLabel,
        kind: 'simulation',
      },
      ...prev,
    ])
  }, [])

  const resetSampleData = useCallback(() => {
    setCompaniesState(SAMPLE_TARGET_COMPANIES)
    setUploadedFileName('AssessHub_Project_1_Starter_Data_Pack.xlsx')
    setLeads(SAMPLE_PREVIEW_LEADS)
    setSimulationRuns(0)
    setLastSimulationAt(null)
    setActivityLog(INITIAL_ACTIVITY_LOG)
    pushToast({
      title: 'Workspace reset',
      description: 'Restored default sample preview records.',
      tone: 'info',
    })
  }, [pushToast])

  const value = useMemo(
    () => ({
      companies,
      setCompanies,
      uploadedFileName,
      useCaseId,
      setUseCaseId,
      leads,
      updateLeadStatus,
      updateLeadDraft,
      evalSignals,
      activityLog,
      recordSimulatedRun,
      simulationRuns,
      lastSimulationAt,
      toasts,
      pushToast,
      dismissToast,
      resetSampleData,
    }),
    [
      companies,
      setCompanies,
      uploadedFileName,
      useCaseId,
      leads,
      updateLeadStatus,
      updateLeadDraft,
      evalSignals,
      activityLog,
      recordSimulatedRun,
      simulationRuns,
      lastSimulationAt,
      toasts,
      pushToast,
      dismissToast,
      resetSampleData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
