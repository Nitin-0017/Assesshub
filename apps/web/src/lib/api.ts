export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'
).replace(/\/$/, '')

export interface HealthResponse {
  status: string
  database: string
  service: string
  version: string
  phase: string
}

export interface ApiAccount {
  id: number
  account_id: string
  company_name: string
  sector: string
  target_role: string
  research_angles: string | null
  official_career_url: string | null
  created_at: string
}

export interface ApiProduct {
  id: number
  product_id: string
  product_name: string
  description: string
  customer_challenge: string | null
  likely_buyer: string | null
  source_url: string | null
}

export interface ApiLead {
  id: number
  lead_id: string
  account_id: string | null
  discovery_run_id: number | null
  company_name: string
  product_id: string | null
  event_summary: string
  published_date: string | null
  date_verified: boolean
  classification_eligible: boolean
  source_title: string | null
  source_domain: string | null
  exact_source_url: string | null
  canonical_url: string | null
  intent_label: string
  reason: string
  confidence: number | null
  missing_evidence: string[]
  buyer_role: string | null
  verified_contact: string | null
  outreach_draft: string | null
  status: string
  supporting_evidence_extract: string | null
  retrieved_date: string | null
  event_fingerprint: string
  created_at: string
  updated_at: string
}

export interface ApiDiscoveryRun {
  id: number
  product_id: string | null
  status: string
  started_at: string
  completed_at: string | null
  companies_processed: number
  queries_executed: number
  sources_found: number
  sources_verified: number
  verified_dates_count: number
  signals_found: number
  relevant_signals: number
  classification_eligible_count: number
  duplicates_skipped: number
  rejected_signals: number
  rate_limited_requests: number
  permanent_provider_errors: number
  errors: string[]
  note: string | null
}

export interface ApiDiscoveryLogEntry {
  timestamp: string
  level: string
  account_id: string | null
  message: string
}

export interface ApiProviderStatus {
  search_provider: string
  search_configured: boolean
  llm_provider: string
  llm_model: string
  llm_configured: boolean
  max_results_per_query: number
  ready_for_live_research: boolean
  message: string
}

export interface ApiDashboardSummary {
  accounts_total: number
  products_total: number
  leads_total: number
  qualified_leads: number
  hot_leads: number
  warm_leads: number
  low_intent_leads: number
  needs_review_leads: number
  evaluation_fixtures_total: number
  discovery_runs_total: number
  intent_breakdown: { name: string; count: number }[]
  recent_runs: ApiDiscoveryRun[]
  phase_notice: string
}

export interface ApiEvalFixture {
  id: number
  fixture_id: string
  fictional_account: string
  age_days: number | null
  simulated_evidence_text: string
  evidence_quality: string
  expected_label: string
  expected_reason: string
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    let message = `API request failed (${response.status})`
    try {
      const body = (await response.json()) as { detail?: unknown }
      if (typeof body.detail === 'string') {
        message = body.detail
      } else if (body.detail && typeof body.detail === 'object' && 'message' in body.detail) {
        message = String((body.detail as { message: unknown }).message)
      }
    } catch {
      // Keep default message
    }
    throw new ApiError(message, response.status)
  }

  return (await response.json()) as T
}

export interface PaginatedLeadsResponse {
  items: ApiLead[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ApiSignalClassification {
  id: number
  lead_id: string
  intent_label: string
  confidence: number
  eligibility_status: string
  eligibility_reasons: string[]
  source_category: string
  reporting_period: string | null
  date_verification_method: string
  matched_rules: string[]
  reasoning: string
  ai_reasoning: string | null
  missing_evidence: string[]
  risk_flags: string[]
  recommended_next_action: string
  used_llm: boolean
  llm_error: string | null
  classification_version: string
  classified_at: string
}

export interface ApiClassMetrics {
  label: string
  support: number
  precision: number
  recall: number
  f1: number
}

export interface ApiBenchmarkRun {
  id: number
  total_cases: number
  correct: number
  incorrect: number
  needs_review_count: number
  excluded_count: number
  accuracy: number
  macro_precision: number
  macro_recall: number
  macro_f1: number
  weighted_f1: number
  per_class: ApiClassMetrics[]
  labels: string[]
  confusion_matrix: number[][]
  classification_version: string
  created_at: string
}

export interface ApiAgentRun {
  id: number
  product_id: string
  status: string
  selected_accounts: string[]
  max_research_rounds: number
  max_queries_per_account: number
  started_at: string
  completed_at: string | null
  total_accounts: number
  completed_accounts: number
  total_search_calls: number
  total_llm_calls: number
  total_evidence_discovered: number
  total_eligible_evidence: number
  total_duplicates_skipped: number
  total_errors: number
  current_account_id: string | null
  current_action: string | null
  stop_reason: string | null
}

export interface ApiAgentAccountRun {
  id: number
  agent_run_id: number
  account_id: string
  research_rounds: number
  queries_executed: number
  search_calls: number
  llm_calls: number
  evidence_discovered: number
  duplicates_skipped: number
  final_intent: string | null
  final_evidence_status: string | null
  stop_reason: string | null
  status: string
}

export interface ApiAgentStep {
  id: number
  agent_run_id: number
  account_id: string | null
  step_number: number
  action: string
  tool_name: string | null
  decision_reason: string
  input_summary: string | null
  output_summary: string | null
  status: string
  started_at: string
  completed_at: string | null
  error_message: string | null
}

export interface ApiDecisionMaker {
  id: number
  account_id: string
  full_name: string
  current_title: string | null
  role_category: string
  seniority_level: string | null
  company_name: string
  professional_profile_url: string | null
  business_email: string | null
  contact_verification_status: string
  identity_verification_status: string
  verification_confidence: number | null
  evidence_count: number
  created_at: string
  updated_at: string
}

export interface ApiDecisionMakerEvidence {
  id: number
  decision_maker_id: number
  source_url: string
  source_domain: string
  source_tier: string
  evidence_excerpt: string
  publication_date: string | null
  date_verification_status: string
  supports_current_role: boolean
  discovered_at: string
}

export interface ApiOutreachDraft {
  id: number
  account_id: string
  lead_id: string | null
  decision_maker_id: number | null
  product_id: string
  channel: string
  subject: string | null
  body: string
  personalization_summary: string
  evidence_references: string[]
  warnings: string[]
  validation_status: string
  draft_status: string
  generated_by_model: string | null
  created_at: string
  updated_at: string
  approved_at: string | null
}

export interface ApiAuditRow {
  lead_id: string
  account_id: string | null
  company_name: string
  source_domain: string | null
  source_category: string
  published_date: string | null
  retrieved_date: string | null
  date_verification_status: string
  signal_type: string
  eligibility_status: string
  eligibility_reasons: string[]
  intent_label: string
  confidence: number | null
  matched_rules: string[]
  reason: string
  used_llm: boolean
  source_url: string | null
}

export interface ApiBenchmarkCase {
  fixture_id: string
  fictional_account: string
  expected_label: string
  predicted_label: string
  correct: boolean
  matched_rules: string[]
  reasoning: string
  age_days: number | null
  evidence_quality: string
}

export const api = {
  health: () => request<HealthResponse>('/api/health'),
  getAccounts: () => request<ApiAccount[]>('/api/accounts'),
  getProducts: () => request<ApiProduct[]>('/api/products'),
  getDashboardSummary: () => request<ApiDashboardSummary>('/api/dashboard/summary'),
  getLeads: (params?: {
    search?: string
    intent?: string
    status?: string
    sort_by?: string
    sort_dir?: 'asc' | 'desc'
    page?: number
    page_size?: number
  }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.intent && params.intent !== 'All') qs.set('intent', params.intent)
    if (params?.status && params.status !== 'All') qs.set('status', params.status)
    if (params?.sort_by) qs.set('sort_by', params.sort_by)
    if (params?.sort_dir) qs.set('sort_dir', params.sort_dir)
    if (params?.page) qs.set('page', String(params.page))
    if (params?.page_size) qs.set('page_size', String(params.page_size))
    const query = qs.toString()
    return request<PaginatedLeadsResponse>(`/api/leads${query ? `?${query}` : ''}`)
  },
  getLead: (leadId: string) => request<ApiLead>(`/api/leads/${encodeURIComponent(leadId)}`),
  updateLeadStatus: (leadId: string, status: string) =>
    request<ApiLead>(`/api/leads/${encodeURIComponent(leadId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getProviderStatus: () => request<ApiProviderStatus>('/api/discovery/providers/status'),
  getDiscoveryRuns: () => request<ApiDiscoveryRun[]>('/api/discovery/runs'),
  getDiscoveryRun: (runId: number) => request<ApiDiscoveryRun>(`/api/discovery/runs/${runId}`),
  getDiscoveryRunResults: (runId: number) =>
    request<ApiLead[]>(`/api/discovery/runs/${runId}/results`),
  getDiscoveryRunLogs: (runId: number) =>
    request<ApiDiscoveryLogEntry[]>(`/api/discovery/runs/${runId}/logs`),
  createDiscoveryRun: (payload: { product_id?: string; account_ids?: string[]; note?: string }) =>
    request<ApiDiscoveryRun>('/api/discovery/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getEvaluationFixtures: () => request<ApiEvalFixture[]>('/api/evaluation/fixtures'),
  getLatestClassification: (leadId: string) =>
    request<ApiSignalClassification | null>(
      `/api/classification/leads/${encodeURIComponent(leadId)}/latest`,
    ),
  classifyLead: (leadId: string, useLlm = false) =>
    request<ApiSignalClassification>(
      `/api/classification/leads/${encodeURIComponent(leadId)}?use_llm=${useLlm}`,
      { method: 'POST' },
    ),
  triggerBenchmarkRun: () =>
    request<ApiBenchmarkRun>('/api/evaluation/benchmark-runs', { method: 'POST' }),
  getBenchmarkRuns: () => request<ApiBenchmarkRun[]>('/api/evaluation/benchmark-runs'),
  getBenchmarkRunCases: (runId: number) =>
    request<ApiBenchmarkCase[]>(`/api/evaluation/benchmark-runs/${runId}/cases`),
  getEvidenceAudit: () => request<ApiAuditRow[]>('/api/evaluation/audit'),
  startAgentRun: (payload: {
    product_id: string
    account_ids: string[]
    max_research_rounds: number
    max_queries_per_account: number
  }) =>
    request<ApiAgentRun>('/api/agent/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAgentRuns: () => request<ApiAgentRun[]>('/api/agent/runs'),
  getAgentRun: (runId: number) => request<ApiAgentRun>(`/api/agent/runs/${runId}`),
  getAgentRunSteps: (runId: number) => request<ApiAgentStep[]>(`/api/agent/runs/${runId}/steps`),
  getAgentRunAccounts: (runId: number) =>
    request<ApiAgentAccountRun[]>(`/api/agent/runs/${runId}/accounts`),
  cancelAgentRun: (runId: number) =>
    request<ApiAgentRun>(`/api/agent/runs/${runId}/cancel`, { method: 'POST' }),
  discoverDecisionMakers: (payload: { account_id: string; product_id: string }) =>
    request<{ discovered_count: number; verified_count: number; stop_reason: string }>(
      '/api/decision-makers/discover',
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getDecisionMakers: (accountId?: string) =>
    request<ApiDecisionMaker[]>(
      `/api/decision-makers${accountId ? `?account_id=${encodeURIComponent(accountId)}` : ''}`,
    ),
  getDecisionMakerEvidence: (dmId: number) =>
    request<ApiDecisionMakerEvidence[]>(`/api/decision-makers/${dmId}/evidence`),
  generateOutreachDraft: (payload: {
    lead_id: string
    decision_maker_id?: number | null
    channel: 'email' | 'linkedin_note' | 'linkedin_followup'
    allow_low_intent?: boolean
  }) =>
    request<ApiOutreachDraft>('/api/outreach/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOutreachDrafts: (leadId?: string) =>
    request<ApiOutreachDraft[]>(
      `/api/outreach/drafts${leadId ? `?lead_id=${encodeURIComponent(leadId)}` : ''}`,
    ),
  updateOutreachDraft: (draftId: number, payload: { subject?: string | null; body: string }) =>
    request<ApiOutreachDraft>(`/api/outreach/drafts/${draftId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  approveOutreachDraft: (draftId: number) =>
    request<ApiOutreachDraft>(`/api/outreach/drafts/${draftId}/approve`, { method: 'POST' }),
  rejectOutreachDraft: (draftId: number) =>
    request<ApiOutreachDraft>(`/api/outreach/drafts/${draftId}/reject`, { method: 'POST' }),
}
