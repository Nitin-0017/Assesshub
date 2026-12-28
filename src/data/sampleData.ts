import type {
  AssessHubUseCase,
  DiscoveryActivityItem,
  LeadRecord,
  SyntheticEvalSignal,
  TargetCompany,
} from '../types'

/**
 * Data seeded from docs/AssessHub_Project_1_Starter_Data_Pack.xlsx
 * (Products, Targets, and Test Signals sheets).
 * Preview lead entries and outreach drafts remain clearly labelled Phase 1
 * simulations — NOT verified live discoveries or real contact records.
 */

export const ASSESSHUB_USE_CASES: AssessHubUseCase[] = [
  {
    id: 'high-volume-hiring',
    title: 'High-volume hiring (P01)',
    subtitle: 'Role-mapped online skill assessments at scale',
    description:
      'Large numbers of sales, service or operations candidates; repetitive screening. Mobile-first candidate experience and role reports.',
    keywords: ['sales & service', 'volume hiring', 'online assessments', 'screening'],
  },
  {
    id: 'job-specific-assessments',
    title: 'Job-specific assessments (P02)',
    subtitle: 'Aptitude, communication & behavioural fit',
    description:
      'Role-relevant assessments for customer-facing sales, service and support roles across branches.',
    keywords: ['frontline roles', 'aptitude', 'communication', 'customer-facing'],
  },
  {
    id: 'ai-video-interview',
    title: 'AI video interview (P03)',
    subtitle: 'Structured interview evaluation at scale',
    description:
      'AI-enabled video evaluation against an approved rubric for customer-facing roles.',
    keywords: ['video interview', 'structured rubric', 'interview automation'],
  },
  {
    id: 'campus-recruitment',
    title: 'Campus / fresher assessments (P04)',
    subtitle: 'Graduate & entry-level job readiness',
    description:
      'Evaluate job readiness consistently across large graduate or entry-level intakes with automated coordination.',
    keywords: ['campus drives', 'graduate intake', 'entry-level', 'fresher hiring'],
  },
  {
    id: 'superbot-automation',
    title: 'SuperBot hiring automation (P05)',
    subtitle: 'Candidate coordination & reminders',
    description:
      'Automated candidate coordination and engagement in supported workflows to save recruiter bandwidth.',
    keywords: ['candidate coordination', 'reminders', 'pre-assessment', 'HR tech'],
  },
  {
    id: 'talent-development',
    title: 'Talent development assessments (P06)',
    subtitle: 'Competency gaps & manager readiness',
    description:
      'Competency-based skill assessments and virtual assessment centres for L&D and talent management.',
    keywords: ['competency gaps', 'assessment centre', 'L&D', 'manager readiness'],
  },
]

export const SAMPLE_TARGET_COMPANIES: TargetCompany[] = [
  {
    id: 'axis-bank',
    name: 'Axis Bank',
    sector: 'Banking',
    domain: 'axis.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    source: 'sample',
  },
  {
    id: 'icici-bank',
    name: 'ICICI Bank',
    sector: 'Banking',
    domain: 'careers.icici.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    source: 'sample',
  },
  {
    id: 'kotak-mahindra',
    name: 'Kotak Mahindra Bank',
    sector: 'Banking',
    domain: 'kotak.bank.in',
    region: 'India',
    sizeBand: 'TA Head / HR COE',
    source: 'sample',
  },
  {
    id: 'idfc-first',
    name: 'IDFC FIRST Bank',
    sector: 'Banking',
    domain: 'careers.idfcfirst.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    source: 'sample',
  },
  {
    id: 'indusind-bank',
    name: 'IndusInd Bank',
    sector: 'Banking',
    domain: 'indusind.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    source: 'sample',
  },
  {
    id: 'yes-bank',
    name: 'YES BANK',
    sector: 'Banking',
    domain: 'yes.bank.in',
    region: 'India',
    sizeBand: 'TA Head / HR COE',
    source: 'sample',
  },
  {
    id: 'federal-bank',
    name: 'Federal Bank',
    sector: 'Banking',
    domain: 'federal.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Recruitment Head',
    source: 'sample',
  },
  {
    id: 'rbl-bank',
    name: 'RBL Bank',
    sector: 'Banking',
    domain: 'rbl.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    source: 'sample',
  },
  {
    id: 'bandhan-bank',
    name: 'Bandhan Bank',
    sector: 'Banking',
    domain: 'bandhan.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Field HR',
    source: 'sample',
  },
  {
    id: 'ujjivan-sfb',
    name: 'Ujjivan Small Finance Bank',
    sector: 'Small finance banking',
    domain: 'ujjivansfb.bank.in',
    region: 'India',
    sizeBand: 'TA Head / Field HR',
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
    id: 'lead-ujjivan',
    companyId: 'ujjivan-sfb',
    companyName: 'Ujjivan Small Finance Bank',
    companyInitials: 'US',
    brandTint: '#0E7490',
    sector: 'Small finance banking',
    domain: 'ujjivansfb.bank.in',
    signalTitle: 'Undated field operations hiring mention (preview)',
    signalSummary:
      'Sample preview scenario: third-party summary referencing branch staffing and field operations assessments, missing primary source date.',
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
    suggestedRole: 'TA Head / Field HR',
    decisionMakerNote: 'Hold until evidence date and primary URL are confirmed.',
    status: 'New',
    lastUpdated: 'Sample preview',
    useCaseId: 'high-volume-hiring',
    outreachSubject: 'Structured assessments for frontline & field roles',
    outreachBody: `Hi [Talent Acquisition Lead],

Wait to send until source evidence is verified. Once confirmed, reference the specific hiring or expansion initiative with the dated link attached.

Best regards,
[Your Name]
AssessHub`,
    isSimulated: true,
  },
]

export const SYNTHETIC_EVAL_SIGNALS: SyntheticEvalSignal[] = [
  {
    id: 'T01',
    companyLabel: 'Demo Bank A',
    signalExcerpt: 'Procurement notice invites suppliers for online aptitude and role-based assessments for branch sales recruitment.',
    sourceType: 'Verified fixture · 5d',
    hasEvidenceDate: true,
    expectedIntent: 'Hot',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Specific assessment vendor need; recent and relevant.',
  },
  {
    id: 'T02',
    companyLabel: 'Demo Bank B',
    signalExcerpt: 'TA team is seeking vendors for automated frontline interview screening and structured candidate evaluation.',
    sourceType: 'Verified fixture · 12d',
    hasEvidenceDate: true,
    expectedIntent: 'Hot',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Direct evaluation of relevant recruitment technology.',
  },
  {
    id: 'T03',
    companyLabel: 'Demo Bank C',
    signalExcerpt: 'Bank announces upcoming mass recruitment of relationship and customer service officers across several regions.',
    sourceType: 'Verified fixture · 8d',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Relevant hiring demand but no stated vendor need.',
  },
  {
    id: 'T04',
    companyLabel: 'Demo Bank D',
    signalExcerpt: 'Company reports opening new rural branches with plans to recruit customer-facing teams.',
    sourceType: 'Verified fixture · 35d',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Credible expansion plus relevant planned hiring.',
  },
  {
    id: 'T05',
    companyLabel: 'Demo Bank E',
    signalExcerpt: 'HR team announces a project to digitise application-to-selection workflows for entry-level recruitment.',
    sourceType: 'Verified fixture · 44d',
    hasEvidenceDate: true,
    expectedIntent: 'Warm',
    expectedRelevant: true,
    predictedIntent: null,
    criteriaNote: 'Process change, but no specific assessment vendor ask.',
  },
  {
    id: 'T06',
    companyLabel: 'Demo Bank F',
    signalExcerpt: 'Bank publishes one vacancy for a senior IT security architect.',
    sourceType: 'Verified fixture · 4d',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Specialist and isolated role, outside selected use case.',
  },
  {
    id: 'T07',
    companyLabel: 'Demo Bank G',
    signalExcerpt: 'Bank wins a sports sponsorship award; no recruitment or workforce plans mentioned.',
    sourceType: 'Verified fixture · 10d',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Unrelated news.',
  },
  {
    id: 'T08',
    companyLabel: 'Demo Bank H',
    signalExcerpt: 'Old campus hiring campaign for graduates ended five months ago.',
    sourceType: 'Verified fixture · 150d',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Stale/closed.',
  },
  {
    id: 'T09',
    companyLabel: 'Demo Bank I',
    signalExcerpt: 'Anonymous post claims the bank will recruit thousands; original company announcement cannot be located.',
    sourceType: 'Missing evidence/date',
    hasEvidenceDate: false,
    expectedIntent: 'Needs Review',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'No verifiable source or publication date.',
  },
  {
    id: 'T10',
    companyLabel: 'Demo Bank A',
    signalExcerpt: 'Same procurement notice as T01 reposted by an aggregator.',
    sourceType: 'Verified duplicate · 5d',
    hasEvidenceDate: true,
    expectedIntent: 'Duplicate',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Same underlying event; merge into T01.',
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
