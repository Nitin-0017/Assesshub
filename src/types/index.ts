export type IntentLevel = 'Hot' | 'Warm' | 'Low' | 'Needs Review'

export type LeadStatus = 'New' | 'Reviewed' | 'Outreach Ready' | 'Contacted' | 'Archived'

export interface TargetCompany {
  id: string
  accountId?: string
  name: string
  sector: string
  domain: string
  officialCareerUrl?: string
  region: string
  sizeBand: string
  researchAngles?: string
  source: 'sample' | 'uploaded'
}

export interface AssessHubUseCase {
  id: string
  productId?: string
  title: string
  subtitle: string
  description: string
  keywords: string[]
}

export interface LeadRecord {
  id: string
  companyId: string
  companyName: string
  companyInitials: string
  brandTint: string
  sector: string
  domain: string
  signalTitle: string
  signalSummary: string
  evidenceSourceLabel: string
  evidenceType: string
  evidenceUrlPlaceholder: string | null
  publishedDate: string
  intent: IntentLevel
  confidence: 'Preview' | 'Pending'
  whyThisLead: string
  aiReasoning: string[]
  missingEvidenceFlags: string[]
  suggestedRole: string
  decisionMakerNote: string
  status: LeadStatus
  lastUpdated: string
  useCaseId: string
  outreachSubject: string
  outreachBody: string
  isSimulated: boolean
}

export interface SyntheticEvalSignal {
  id: string
  companyLabel: string
  signalExcerpt: string
  sourceType: string
  hasEvidenceDate: boolean
  expectedIntent: IntentLevel | 'Duplicate'
  expectedRelevant: boolean
  predictedIntent: IntentLevel | null
  criteriaNote: string
}

export interface DiscoveryActivityItem {
  id: string
  title: string
  detail: string
  timestamp: string
  kind: 'config' | 'simulation' | 'review' | 'system'
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: 'success' | 'info' | 'warning'
}
