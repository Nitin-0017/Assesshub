import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  api,
  type ApiAccount,
  type ApiDashboardSummary,
  type ApiDiscoveryRun,
  type ApiEvalFixture,
  type ApiLead,
  type ApiProduct,
  type HealthResponse,
} from '../lib/api'
import type { ToastMessage } from '../types'

export type ApiConnectionState = 'loading' | 'connected' | 'degraded' | 'offline'

interface AppContextValue {
  apiState: ApiConnectionState
  apiError: string | null
  health: HealthResponse | null
  accounts: ApiAccount[]
  products: ApiProduct[]
  selectedProductId: string
  setSelectedProductId: (id: string) => void
  summary: ApiDashboardSummary | null
  leads: ApiLead[]
  discoveryRuns: ApiDiscoveryRun[]
  evalFixtures: ApiEvalFixture[]
  isLoading: boolean
  refreshAll: () => Promise<void>
  updateLeadStatus: (leadId: string, status: string) => Promise<void>
  createDiscoveryRun: (productId: string, note?: string) => Promise<ApiDiscoveryRun | null>
  toasts: ToastMessage[]
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void
  dismissToast: (id: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [apiState, setApiState] = useState<ApiConnectionState>('loading')
  const [apiError, setApiError] = useState<string | null>(null)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [accounts, setAccounts] = useState<ApiAccount[]>([])
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [selectedProductId, setSelectedProductId] = useState<string>('P01')
  const [summary, setSummary] = useState<ApiDashboardSummary | null>(null)
  const [leads, setLeads] = useState<ApiLead[]>([])
  const [discoveryRuns, setDiscoveryRuns] = useState<ApiDiscoveryRun[]>([])
  const [evalFixtures, setEvalFixtures] = useState<ApiEvalFixture[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3600)
  }, [])

  const refreshAll = useCallback(async () => {
    setIsLoading(true)
    setApiError(null)
    try {
      const [
        healthRes,
        accountsRes,
        productsRes,
        summaryRes,
        leadsRes,
        runsRes,
        fixturesRes,
      ] = await Promise.all([
        api.health(),
        api.getAccounts(),
        api.getProducts(),
        api.getDashboardSummary(),
        api.getLeads({ page: 1, page_size: 100 }),
        api.getDiscoveryRuns(),
        api.getEvaluationFixtures(),
      ])

      setHealth(healthRes)
      setApiState(healthRes.status === 'ok' ? 'connected' : 'degraded')
      setAccounts(accountsRes)
      setProducts(productsRes)
      if (productsRes.length > 0 && !productsRes.some((p) => p.product_id === selectedProductId)) {
        setSelectedProductId(productsRes[0].product_id)
      }
      setSummary(summaryRes)
      setLeads(leadsRes.items)
      setDiscoveryRuns(runsRes)
      setEvalFixtures(fixturesRes)
    } catch (err) {
      setApiState('offline')
      setHealth(null)
      setApiError(
        err instanceof Error && !/failed to fetch|networkerror|localhost/i.test(err.message)
          ? err.message
          : "We couldn't connect to the intelligence service. Please try again.",
      )
    } finally {
      setIsLoading(false)
    }
  }, [selectedProductId])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      api.health(),
      api.getAccounts(),
      api.getProducts(),
      api.getDashboardSummary(),
      api.getLeads({ page: 1, page_size: 100 }),
      api.getDiscoveryRuns(),
      api.getEvaluationFixtures(),
    ])
      .then(([healthRes, accountsRes, productsRes, summaryRes, leadsRes, runsRes, fixturesRes]) => {
        if (cancelled) return
        setHealth(healthRes)
        setApiState(healthRes.status === 'ok' ? 'connected' : 'degraded')
        setAccounts(accountsRes)
        setProducts(productsRes)
        if (productsRes.length > 0 && !productsRes.some((p) => p.product_id === 'P01')) {
          setSelectedProductId(productsRes[0].product_id)
        }
        setSummary(summaryRes)
        setLeads(leadsRes.items)
        setDiscoveryRuns(runsRes)
        setEvalFixtures(fixturesRes)
      })
      .catch((err) => {
        if (cancelled) return
        setApiState('offline')
        setHealth(null)
        setApiError(
          err instanceof Error && !/failed to fetch|networkerror|localhost/i.test(err.message)
            ? err.message
            : "We couldn't connect to the intelligence service. Please try again.",
        )
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const updateLeadStatus = useCallback(
    async (leadId: string, status: string) => {
      try {
        const updated = await api.updateLeadStatus(leadId, status)
        setLeads((prev) => prev.map((l) => (l.lead_id === leadId ? updated : l)))
        const nextSummary = await api.getDashboardSummary()
        setSummary(nextSummary)
        pushToast({
          title: 'Status updated',
          description: `${updated.company_name} marked as ${updated.status}.`,
          tone: 'success',
        })
      } catch (err) {
        pushToast({
          title: 'Status update failed',
          description: err instanceof Error ? err.message : 'API error while updating status.',
          tone: 'warning',
        })
      }
    },
    [pushToast],
  )

  const createDiscoveryRun = useCallback(
    async (productId: string, note?: string) => {
      try {
        const run = await api.createDiscoveryRun({ product_id: productId, note })
        setDiscoveryRuns((prev) => [run, ...prev])
        const nextSummary = await api.getDashboardSummary()
        setSummary(nextSummary)
        pushToast({
          title: 'Discovery run recorded',
          description: `Run #${run.id} saved as "${run.status}". No live research was executed.`,
          tone: 'info',
        })
        return run
      } catch (err) {
        pushToast({
          title: 'Could not record run',
          description: err instanceof Error ? err.message : 'API request failed.',
          tone: 'warning',
        })
        return null
      }
    },
    [pushToast],
  )

  const value = useMemo(
    () => ({
      apiState,
      apiError,
      health,
      accounts,
      products,
      selectedProductId,
      setSelectedProductId,
      summary,
      leads,
      discoveryRuns,
      evalFixtures,
      isLoading,
      refreshAll,
      updateLeadStatus,
      createDiscoveryRun,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      apiState,
      apiError,
      health,
      accounts,
      products,
      selectedProductId,
      summary,
      leads,
      discoveryRuns,
      evalFixtures,
      isLoading,
      refreshAll,
      updateLeadStatus,
      createDiscoveryRun,
      toasts,
      pushToast,
      dismissToast,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
