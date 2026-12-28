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
    productId: 'P01',
    title: 'High-volume hiring (P01)',
    subtitle: 'Role-mapped online skill assessments at scale',
    description:
      'Large numbers of sales, service or operations candidates; repetitive screening. Role-mapped online skill assessments, mobile-first candidate experience and role reports.',
    keywords: ['sales & service', 'volume hiring', 'online assessments', 'screening'],
  },
  {
    id: 'job-specific-assessments',
    productId: 'P02',
    title: 'Job-specific assessments (P02)',
    subtitle: 'Aptitude, communication & behavioural fit',
    description:
      'Need to check aptitude, communication, functional and behavioural fit for frontline roles. Role-relevant assessments for customer-facing sales, service and support roles.',
    keywords: ['frontline roles', 'aptitude', 'communication', 'customer-facing'],
  },
  {
    id: 'ai-video-interview',
    productId: 'P03',
    title: 'AI video interview (P03)',
    subtitle: 'Structured interview evaluation at scale',
    description:
      'Need structured interview evaluation at scale for customer-facing roles. AI-enabled video evaluation against an approved rubric.',
    keywords: ['video interview', 'structured rubric', 'interview automation'],
  },
  {
    id: 'campus-recruitment',
    productId: 'P04',
    title: 'Campus / fresher assessments (P04)',
    subtitle: 'Graduate & entry-level job readiness',
    description:
      'Evaluate job readiness consistently across large graduate or entry-level intakes. Role-relevant employability and skills assessments with automated coordination.',
    keywords: ['campus drives', 'graduate intake', 'entry-level', 'fresher hiring'],
  },
  {
    id: 'superbot-automation',
    productId: 'P05',
    title: 'SuperBot hiring automation (P05)',
    subtitle: 'Candidate coordination & reminders',
    description:
      'Recruiters spend time coordinating candidates, reminders and pre-assessment activities. Automated candidate coordination and engagement in supported workflows.',
    keywords: ['candidate coordination', 'reminders', 'pre-assessment', 'HR tech'],
  },
  {
    id: 'talent-development',
    productId: 'P06',
    title: 'Talent development assessments (P06)',
    subtitle: 'Competency gaps & manager readiness',
    description:
      'Understand competency gaps, readiness for manager roles and development needs. Competency-based skill assessments and virtual assessment centres.',
    keywords: ['competency gaps', 'assessment centre', 'L&D', 'manager readiness'],
  },
]

export const SAMPLE_TARGET_COMPANIES: TargetCompany[] = [
  {
    id: 'axis-bank',
    accountId: 'A01',
    name: 'Axis Bank',
    sector: 'Banking',
    domain: 'axis.bank.in',
    officialCareerUrl: 'https://www.axis.bank.in/careers',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    researchAngles: 'Frontline sales, service and graduate recruiting',
    source: 'sample',
  },
  {
    id: 'icici-bank',
    accountId: 'A02',
    name: 'ICICI Bank',
    sector: 'Banking',
    domain: 'careers.icici.bank.in',
    officialCareerUrl: 'https://careers.icici.bank.in/CareerApplicant/career/job-listing/',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    researchAngles: 'Branch sales, relationship management, entry-level hiring',
    source: 'sample',
  },
  {
    id: 'kotak-mahindra',
    accountId: 'A03',
    name: 'Kotak Mahindra Bank',
    sector: 'Banking',
    domain: 'kotak.bank.in',
    officialCareerUrl: 'https://www.kotak.bank.in/en/about-us/careers.html',
    region: 'India',
    sizeBand: 'TA Head / HR COE',
    researchAngles: 'Branch banking, customer acquisition and sales roles',
    source: 'sample',
  },
  {
    id: 'idfc-first',
    accountId: 'A04',
    name: 'IDFC FIRST Bank',
    sector: 'Banking',
    domain: 'careers.idfcfirst.bank.in',
    officialCareerUrl: 'https://careers.idfcfirst.bank.in/in/en',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    researchAngles: 'Retail banking, customer service and branch expansion',
    source: 'sample',
  },
  {
    id: 'indusind-bank',
    accountId: 'A05',
    name: 'IndusInd Bank',
    sector: 'Banking',
    domain: 'indusind.bank.in',
    officialCareerUrl: 'https://www.indusind.bank.in/in/en/personal/test-career.html',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    researchAngles: 'Frontline sales, service roles and graduate programmes',
    source: 'sample',
  },
  {
    id: 'yes-bank',
    accountId: 'A06',
    name: 'YES BANK',
    sector: 'Banking',
    domain: 'yes.bank.in',
    officialCareerUrl: 'https://www.yes.bank.in/work-with-us/career-opportunities',
    region: 'India',
    sizeBand: 'TA Head / HR COE',
    researchAngles: 'Relationship managers, customer service, hiring process changes',
    source: 'sample',
  },
  {
    id: 'federal-bank',
    accountId: 'A07',
    name: 'Federal Bank',
    sector: 'Banking',
    domain: 'federal.bank.in',
    officialCareerUrl: 'https://www.federal.bank.in/careers',
    region: 'India',
    sizeBand: 'TA Head / Recruitment Head',
    researchAngles: 'Branch staff, entry-level and customer service roles',
    source: 'sample',
  },
  {
    id: 'rbl-bank',
    accountId: 'A08',
    name: 'RBL Bank',
    sector: 'Banking',
    domain: 'rbl.bank.in',
    officialCareerUrl: 'https://www.rbl.bank.in/careers',
    region: 'India',
    sizeBand: 'TA Head / Retail HR',
    researchAngles: 'Relationship managers, retail banking and branch staffing',
    source: 'sample',
  },
  {
    id: 'bandhan-bank',
    accountId: 'A09',
    name: 'Bandhan Bank',
    sector: 'Banking',
    domain: 'bandhan.bank.in',
    officialCareerUrl: 'https://bandhan.bank.in/careers',
    region: 'India',
    sizeBand: 'TA Head / Field HR',
    researchAngles: 'Branch roles, microbanking, field sales and service',
    source: 'sample',
  },
  {
    id: 'ujjivan-sfb',
    accountId: 'A10',
    name: 'Ujjivan Small Finance Bank',
    sector: 'Small finance banking',
    domain: 'ujjivansfb.bank.in',
    officialCareerUrl: 'https://www.ujjivansfb.bank.in/careers-home',
    region: 'India',
    sizeBand: 'TA Head / Field HR',
    researchAngles: 'Branch staffing, sales, service and field operations',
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
  {
    id: 'T11',
    companyLabel: 'Demo Bank J',
    signalExcerpt: 'An authorised tender for assessment vendors has been explicitly withdrawn.',
    sourceType: 'Verified fixture · 2d',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Closed even though recent.',
  },
  {
    id: 'T12',
    companyLabel: 'Demo Bank K',
    signalExcerpt: 'New CHRO appointed; article describes no hiring or HR technology mandate.',
    sourceType: 'Verified fixture · 22d',
    hasEvidenceDate: true,
    expectedIntent: 'Low',
    expectedRelevant: false,
    predictedIntent: null,
    criteriaNote: 'Appointment alone is not a relevant buying signal.',
  },
]

export const INITIAL_ACTIVITY_LOG: DiscoveryActivityItem[] = [
  {
    id: 'act-1',
    title: 'Starter data pack loaded',
    detail: '10 banking target accounts (A01–A10) and 6 products (P01–P06) ready.',
    timestamp: 'Just now',
    kind: 'system',
  },
  {
    id: 'act-2',
    title: 'Excel starter pack parser ready',
    detail: 'Upload any .xlsx or .csv file on Discovery (auto-detects Targets tab & row headers).',
    timestamp: 'Ready',
    kind: 'config',
  },
  {
    id: 'act-3',
    title: 'Synthetic evaluation set loaded',
    detail: '12 benchmark fixtures (T01–T12) ready for Phase 2 AI scoring comparison.',
    timestamp: 'Ready',
    kind: 'review',
  },
]
