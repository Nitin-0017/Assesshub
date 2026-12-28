import type {
  AssessHubUseCase,
  DiscoveryActivityItem,
  LeadRecord,
  SyntheticEvalSignal,
  TargetCompany,
} from '../types'

/**
 * NOTE ON DATA PROVENANCE:
 * The Excel starter data pack referenced in the brief was not attached in this environment.
 * All target accounts, preview leads, and outreach drafts below are clearly labelled
 * sample previews for Phase 1 UI demonstration — NOT verified live discoveries or real contacts.
 */

export const ASSESSHUB_USE_CASES: AssessHubUseCase[] = [
  {
    id: 'high-volume-hiring',
    title: 'High-volume hiring',
    subtitle: 'Large-scale recruitment and candidate assessment',
    description:
      'Prioritises accounts announcing bulk hiring drives, rapid branch expansion, or recruitment platform RFPs.',
    keywords: ['bulk hiring', 'branch expansion', 'assessment platform', 'volume recruitment'],
  },
  {
    id: 'campus-recruitment',
    title: 'Campus & graduate hiring',
    subtitle: 'University drives, trainee cohorts, and aptitude screening',
    description:
      'Surfaces graduate trainee programs, management associate intakes, and early-career assessment needs.',
    keywords: ['campus', 'graduate trainee', 'probationary officer', 'management associate'],
  },
  {
    id: 'digital-tech-hiring',
    title: 'Technical & digital roles',
    subtitle: 'Engineering, data, and digital transformation teams',
    description:
      'Highlights digital banking hubs, cloud/AI engineering expansion, and structured skills evaluation.',
    keywords: ['engineering hub', 'data science', 'digital banking', 'technology centre'],
  },
  {
    id: 'frontline-operations',
    title: 'Frontline & branch ops',
    subtitle: 'Customer service, sales executives, and regional staffing',
    description:
      'Targets regional service hubs, teller/relationship manager drives, and operational scaling signals.',
    keywords: ['relationship manager', 'customer service', 'regional hub', 'branch rollout'],
  },
  {
    id: 'lateral-leadership',
    title: 'Lateral & leadership assessment',
    subtitle: 'Competency mapping and structured mid-senior selection',
    description:
      'Finds senior hiring programs, role-specific competency initiatives, and HR transformation notices.',
    keywords: ['leadership hiring', 'talent transformation', 'competency framework', 'HRMS'],
  },
]

export const SAMPLE_TARGET_COMPANIES: TargetCompany[] = [
  {
    id: 'icici-bank',
    name: 'ICICI Bank',
    sector: 'Banking & Financial Services',
    domain: 'icicibank.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'axis-bank',
    name: 'Axis Bank',
    sector: 'Banking & Financial Services',
    domain: 'axisbank.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'kotak-mahindra',
    name: 'Kotak Mahindra Bank',
    sector: 'Banking & Financial Services',
    domain: 'kotak.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'federal-bank',
    name: 'Federal Bank',
    sector: 'Banking & Financial Services',
    domain: 'federalbank.co.in',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'yes-bank',
    name: 'YES BANK',
    sector: 'Banking & Financial Services',
    domain: 'yesbank.in',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'hdfc-bank',
    name: 'HDFC Bank',
    sector: 'Banking & Financial Services',
    domain: 'hdfcbank.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'indusind-bank',
    name: 'IndusInd Bank',
    sector: 'Banking & Financial Services',
    domain: 'indusind.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'idfc-first',
    name: 'IDFC FIRST Bank',
    sector: 'Banking & Financial Services',
    domain: 'idfcfirstbank.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'bandhan-bank',
    name: 'Bandhan Bank',
    sector: 'Banking & Financial Services',
    domain: 'bandhanbank.com',
    region: 'India',
    sizeBand: '10,000+ employees',
    source: 'sample',
  },
  {
    id: 'rbl-bank',
    name: 'RBL Bank',
    sector: 'Banking & Financial Services',
    domain: 'rblbank.com',
    region: 'India',
    sizeBand: '5,000–10,000 employees',
    source: 'sample',
  },
]

export const SAMPLE_PREVIEW_LEADS: LeadRecord[] = [
  {
    id: 'lead-icici',
    companyId: 'icici-bank',
    companyName: 'ICICI Bank',
    companyInitials: 'IC',
    brandTint: '#C84B31',
    sector: 'Banking & Financial Services',
    domain: 'icicibank.com',
    signalTitle: 'High-volume recruitment assessment requirement (preview)',
    signalSummary:
      'Sample preview scenario: public careers update indicating scaled hiring across retail operations and digital onboarding roles, creating strong alignment with automated screening.',
    evidenceSourceLabel: 'Careers page (preview placeholder)',
    evidenceType: 'Procurement / Careers',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Hot',
    confidence: 'Preview',
    whyThisLead:
      'Explicit volume-hiring language paired with a structured assessment workflow need aligns directly with AssessHub’s High-volume hiring module.',
    aiReasoning: [
      'Signal matches target use case: high-volume recruitment and standardized screening.',
      'In a live run, the model verifies exact publication date and links the primary source URL.',
      'Duplicate check ensures re-running discovery updates this account rather than creating a new row.',
    ],
    missingEvidenceFlags: ['Live source URL not fetched in Phase 1 frontend preview.'],
    suggestedRole: 'Head of Talent Acquisition',
    decisionMakerNote:
      'Role recommendation only. No personal contact details are enriched or invented in Phase 1.',
    status: 'New',
    lastUpdated: 'Sample preview',
    useCaseId: 'high-volume-hiring',
    outreachSubject: 'Supporting high-volume hiring workflows at ICICI Bank',
    outreachBody: `Hi [Talent Acquisition Lead],

I’m reaching out from AssessHub. When banking teams scale hiring across operations and customer-facing roles, keeping screening fast, consistent, and fair without overloading recruiters becomes the main bottleneck.

AssessHub helps enterprise hiring teams automate structured candidate assessments at volume while giving hiring managers clear, comparable scorecards.

Would it be useful to share a quick 2-minute overview of how we support similar high-volume hiring drives?

Best regards,
[Your Name]
AssessHub Intelligence`,
    isSimulated: true,
  },
  {
    id: 'lead-axis',
    companyId: 'axis-bank',
    companyName: 'Axis Bank',
    companyInitials: 'AX',
    brandTint: '#8B2252',
    sector: 'Banking & Financial Services',
    domain: 'axisbank.com',
    signalTitle: 'Regional branch expansion with multi-city hiring (preview)',
    signalSummary:
      'Sample preview scenario: regional expansion announcement referencing multi-location staffing for frontline branch and relationship roles.',
    evidenceSourceLabel: 'Press release (preview placeholder)',
    evidenceType: 'Expansion Notice',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Warm',
    confidence: 'Preview',
    whyThisLead:
      'Branch network growth typically triggers recurring frontline hiring cycles, making this a strong fit for role-based aptitude and communication assessments.',
    aiReasoning: [
      'Expansion signal implies downstream hiring rather than an explicit software tender.',
      'Classified Warm until an active hiring volume or assessment vendor notice is verified.',
    ],
    missingEvidenceFlags: ['Exact headcount and live announcement link pending Phase 2 discovery.'],
    suggestedRole: 'VP, People Operations & Staffing',
    decisionMakerNote:
      'Role recommendation only. Verify public professional profile during Phase 2.',
    status: 'Reviewed',
    lastUpdated: 'Sample preview',
    useCaseId: 'frontline-operations',
    outreachSubject: 'Scaling frontline hiring as Axis Bank expands regionally',
    outreachBody: `Hi [People Operations Lead],

Congratulations on your team’s continued regional expansion. Opening new locations often creates sharp spikes in frontline and relationship manager hiring across multiple cities.

AssessHub helps distributed TA teams standardize screening across branches with short, role-relevant assessments that speed up shortlisting.

Open to a brief chat next week on how your team currently handles multi-location screening?

Best,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
  {
    id: 'lead-kotak',
    companyId: 'kotak-mahindra',
    companyName: 'Kotak Mahindra Bank',
    companyInitials: 'KM',
    brandTint: '#1F4F9C',
    sector: 'Banking & Financial Services',
    domain: 'kotak.com',
    signalTitle: 'Campus & lateral digital hiring program (preview)',
    signalSummary:
      'Sample preview scenario: annual graduate cohort and lateral digital engineering intake described in careers overview.',
    evidenceSourceLabel: 'Public announcement (preview placeholder)',
    evidenceType: 'Campus Program',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Warm',
    confidence: 'Preview',
    whyThisLead:
      'Combined campus and digital hiring drives benefit from unified coding, cognitive, and situational judgment assessments.',
    aiReasoning: [
      'Strong product fit for Campus & digital assessment tracks.',
      'No explicit RFP or urgency date attached in this simulated preview.',
    ],
    missingEvidenceFlags: ['Application window dates require live source confirmation.'],
    suggestedRole: 'Director, Early Careers & Campus Hiring',
    decisionMakerNote: 'Role suggestion only — no verified contact attached.',
    status: 'Outreach Ready',
    lastUpdated: 'Sample preview',
    useCaseId: 'campus-recruitment',
    outreachSubject: 'Streamlining campus & digital cohorts at Kotak',
    outreachBody: `Hi [Early Careers Lead],

Managing both campus intakes and digital lateral hiring usually means juggling fragmented test tools and inconsistent evaluation rubrics.

At AssessHub, we help banking HR teams run unified aptitude, role-play, and technical assessments in one workspace—so recruiters spend less time manually screening resumes.

Happy to share a short walkthrough if campus planning is top of mind this quarter.

Best regards,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
  {
    id: 'lead-federal',
    companyId: 'federal-bank',
    companyName: 'Federal Bank',
    companyInitials: 'FB',
    brandTint: '#1B5E9E',
    sector: 'Banking & Financial Services',
    domain: 'federalbank.co.in',
    signalTitle: 'Operations & relationship manager drive (preview)',
    signalSummary:
      'Sample preview scenario: multi-region operations recruitment campaign highlighting structured onboarding and screening needs.',
    evidenceSourceLabel: 'Careers portal (preview placeholder)',
    evidenceType: 'Hiring Drive',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Hot',
    confidence: 'Preview',
    whyThisLead:
      'Clear near-term hiring volume across standardized operational roles matches AssessHub’s fastest time-to-value deployment.',
    aiReasoning: [
      'Role standardization makes automated screening immediately impactful.',
      'Marked Hot in preview to demonstrate priority queue styling and detail inspection.',
    ],
    missingEvidenceFlags: ['Live careers posting URL pending backend connector.'],
    suggestedRole: 'Head of HR & Talent Strategy',
    decisionMakerNote: 'Role suggestion only — no personal profile fetched.',
    status: 'New',
    lastUpdated: 'Sample preview',
    useCaseId: 'high-volume-hiring',
    outreachSubject: 'Faster shortlisting for Federal Bank’s operations hiring',
    outreachBody: `Hi [HR Lead],

When operations and relationship manager hiring ramps up across regions, recruiter bandwidth gets stretched quickly before the first interview round even starts.

AssessHub provides quick, role-calibrated assessments that help teams prioritize top-fit candidates consistently across every hiring location.

Would a concise comparison or sample assessment pack be helpful for your team?

Best,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
  {
    id: 'lead-idfc',
    companyId: 'idfc-first',
    companyName: 'IDFC FIRST Bank',
    companyInitials: 'IF',
    brandTint: '#9C2730',
    sector: 'Banking & Financial Services',
    domain: 'idfcfirstbank.com',
    signalTitle: 'Digital product & engineering talent expansion (preview)',
    signalSummary:
      'Sample preview scenario: technology blog post referencing growing product engineering and analytics teams.',
    evidenceSourceLabel: 'Newsroom / Blog (preview placeholder)',
    evidenceType: 'Tech Growth',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Warm',
    confidence: 'Preview',
    whyThisLead:
      'Growing engineering and analytics teams often seek practical skills assessments to shorten hiring loops.',
    aiReasoning: [
      'Relevant signal for technical assessment track.',
      'Awaiting explicit recruitment-tech buying intent or dated hiring surge.',
    ],
    missingEvidenceFlags: ['Needs live article date and role count confirmation.'],
    suggestedRole: 'Head of Technical Recruiting',
    decisionMakerNote: 'Role suggestion only — no contact enriched.',
    status: 'New',
    lastUpdated: 'Sample preview',
    useCaseId: 'digital-tech-hiring',
    outreachSubject: 'Practical skills screening for IDFC FIRST’s tech teams',
    outreachBody: `Hi [Technical Recruiting Lead],

Scaling digital product and engineering teams often puts pressure on engineering managers to review too many screening rounds manually.

AssessHub enables structured, role-relevant evaluations that keep technical bar high while cutting turnaround time for candidates.

Would it make sense to exchange notes on how you currently structure early technical screening?

Best,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
  {
    id: 'lead-yes',
    companyId: 'yes-bank',
    companyName: 'YES BANK',
    companyInitials: 'YB',
    brandTint: '#264796',
    sector: 'Banking & Financial Services',
    domain: 'yesbank.in',
    signalTitle: 'Evergreen careers page refresh (preview)',
    signalSummary:
      'Sample preview scenario: general careers page update with no specific volume target, timeline, or assessment tooling mention.',
    evidenceSourceLabel: 'Careers page (preview placeholder)',
    evidenceType: 'General Update',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Sample · Unverified',
    intent: 'Low',
    confidence: 'Preview',
    whyThisLead:
      'Generic hiring language does not indicate immediate buying urgency; kept in the queue for future signal monitoring.',
    aiReasoning: [
      'Lacks role volume, expansion trigger, or platform requirement.',
      'Correctly deprioritised as Low intent so sales teams focus on stronger evidence.',
    ],
    missingEvidenceFlags: [
      'No specific hiring volume stated.',
      'No publication timestamp in sample preview.',
    ],
    suggestedRole: 'Talent Acquisition Manager',
    decisionMakerNote: 'Deprioritised — hold outreach until stronger signal appears.',
    status: 'Archived',
    lastUpdated: 'Sample preview',
    useCaseId: 'high-volume-hiring',
    outreachSubject: 'Quick intro from AssessHub for future hiring cycles',
    outreachBody: `Hi [Talent Acquisition Lead],

Keeping this brief — if your team expects upcoming spikes in frontline or graduate hiring, AssessHub offers lightweight, structured assessments that integrate smoothly into existing screening flows.

Happy to stay in touch whenever hiring volume picks up.

Best regards,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
  {
    id: 'lead-hdfc',
    companyId: 'hdfc-bank',
    companyName: 'HDFC Bank',
    companyInitials: 'HB',
    brandTint: '#144272',
    sector: 'Banking & Financial Services',
    domain: 'hdfcbank.com',
    signalTitle: 'Undated HR transformation mention (preview)',
    signalSummary:
      'Sample preview scenario: third-party summary referencing workforce upskilling and assessment needs, missing primary source date.',
    evidenceSourceLabel: 'Third-party summary (needs verification)',
    evidenceType: 'HR Mention',
    evidenceUrlPlaceholder: null,
    publishedDate: 'Missing date',
    intent: 'Needs Review',
    confidence: 'Pending',
    whyThisLead:
      'Topic appears highly relevant, but missing publication date and primary source confirmation require human review before prioritisation.',
    aiReasoning: [
      'Flagged automatically as Needs Review because evidence freshness cannot be verified.',
      'Demonstrates the brief’s requirement to flag missing evidence instead of guessing.',
    ],
    missingEvidenceFlags: [
      'Publication date missing.',
      'Primary public source link required before upgrading to Hot or Warm.',
    ],
    suggestedRole: 'SVP, Talent Acquisition & Assessments',
    decisionMakerNote: 'Hold until evidence date and primary URL are confirmed.',
    status: 'New',
    lastUpdated: 'Sample preview',
    useCaseId: 'lateral-leadership',
    outreachSubject: 'Structured assessments for evolving banking roles',
    outreachBody: `Hi [Talent Acquisition Lead],

Wait to send until source evidence is verified. Once confirmed, reference the specific hiring or transformation initiative with the dated link attached.

Best regards,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
]

export const SYNTHETIC_EVAL_SIGNALS: SyntheticEvalSignal[] = [
  {
    id: 'EVAL-01',
    companyLabel: 'Synthetic Account A',
    signalExcerpt: 'Published RFP seeking automated online assessment platform for 2,500+ annual retail hires.',
    sourceType: 'Procurement notice',
    hasEvidenceDate: true,
    expectedIntent: 'Hot',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Explicit assessment software demand + quantified volume.',
  },
  {
    id: 'EVAL-02',
    companyLabel: 'Synthetic Account B',
    signalExcerpt: 'Announced 80 new regional branches opening over the next two quarters with staffing underway.',
    sourceType: 'Press release',
    hasEvidenceDate: true,
    expectedIntent: 'Hot',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Concrete near-term expansion driving frontline volume hiring.',
  },
  {
    id: 'EVAL-03',
    companyLabel: 'Synthetic Account C',
    signalExcerpt: 'Launched national graduate trainee hiring drive across 18 universities for next cohort.',
    sourceType: 'Campus newsroom',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Strong use-case alignment for campus assessment, indirect buying signal.',
  },
  {
    id: 'EVAL-04',
    companyLabel: 'Synthetic Account D',
    signalExcerpt: 'Opened new digital engineering hub targeting 150 product, QA, and data specialists.',
    sourceType: 'Business news',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Quantified tech hiring; relevant to technical screening track.',
  },
  {
    id: 'EVAL-05',
    companyLabel: 'Synthetic Account E',
    signalExcerpt: 'Quarterly earnings note mentioning steady workforce growth and ongoing hiring investments.',
    sourceType: 'Investor update',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Macro statement without role specificity or platform need.',
  },
  {
    id: 'EVAL-06',
    companyLabel: 'Synthetic Account F',
    signalExcerpt: 'Standard evergreen careers banner: "We are always looking for passionate professionals."',
    sourceType: 'Careers page',
    hasEvidenceDate: false,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Boilerplate text; no actionable hiring trigger.',
  },
  {
    id: 'EVAL-07',
    companyLabel: 'Synthetic Account G',
    signalExcerpt: 'Mentions replacing manual resume screening with structured competency tests (no date found).',
    sourceType: 'Blog snippet',
    hasEvidenceDate: false,
    expectedIntent: 'Needs Review',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'High topical relevance, but missing publication date must be flagged.',
  },
  {
    id: 'EVAL-08',
    companyLabel: 'Synthetic Account H',
    signalExcerpt: 'Appointed new Head of Talent Acquisition following multi-year HR modernization initiative.',
    sourceType: 'Leadership news',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Leadership change creates evaluation window for new hiring tools.',
  },
  {
    id: 'EVAL-09',
    companyLabel: 'Synthetic Account I',
    signalExcerpt: 'Sponsored community hackathon for university students with no disclosed hiring quota.',
    sourceType: 'Event page',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Brand/CSR event; weak link to structured hiring demand.',
  },
  {
    id: 'EVAL-10',
    companyLabel: 'Synthetic Account J',
    signalExcerpt: 'Unverified forum post claiming large upcoming branch layoffs and hiring freeze.',
    sourceType: 'Unverified forum',
    hasEvidenceDate: false,
    expectedIntent: 'Needs Review',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Unapproved source and negative signal; must flag for human check.',
  },
]

export const INITIAL_ACTIVITY_LOG: DiscoveryActivityItem[] = [
  {
    id: 'act-1',
    title: 'Sample workspace initialised',
    detail: '10 sample banking accounts loaded for Phase 1 frontend preview.',
    timestamp: 'Just now',
    kind: 'system',
  },
  {
    id: 'act-2',
    title: 'Excel starter pack parser ready',
    detail: 'Upload any .xlsx or .csv file on Discovery to replace sample targets.',
    timestamp: 'Ready',
    kind: 'config',
  },
  {
    id: 'act-3',
    title: 'Synthetic evaluation set loaded',
    detail: '10 benchmark test signals ready for Phase 2 AI scoring comparison.',
    timestamp: 'Ready',
    kind: 'review',
  },
]
