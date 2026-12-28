# AssessHub — Final Evaluation Report (Phase 7)

This report documents the actual, measured state of AssessHub Intelligence after executing a fresh bounded 10-company live evaluation (`Agent Run #6`) against real PostgreSQL 16, Tavily, and Groq (`openai/gpt-oss-20b`). No metrics, contacts, or visual QA results are fabricated.

---

## 1. Execution Summary (`Agent Run #6`)
- **Product**: `P01 — High-volume hiring`
- **Scope**: `A01`–`A10` (all 10 starter workbook banking accounts)
- **Limits**: `max_research_rounds=1`, `max_queries_per_account=1`, `max_results_per_query=2`, `include_decision_makers=True`, `include_outreach=True`, `max_dm_queries=1`
- **Status**: `completed` (`10/10` accounts, `0` errors)
- **Duration**: `60.4s`
- **Actual API calls**: `9` Tavily search calls (`A04` reused with `0`), `5` Groq planner calls (`A07`–`A10` used deterministic fallback)
- **Evidence**: `5` new evidence records saved, `3` duplicates skipped, `0` new eligible records

## 2. Per-Account Evaluation Results

| ID | Company | Status | Intent | Evidence Status | Searches | Groq Calls | New Ev | Dupes | Total Leads | Eligible | DMs |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| A01 | Axis Bank | completed | Low | Classified | 1 | 1 | 1 | 0 | 6 | 1 | 0 |
| A02 | ICICI Bank | completed | Low | Classified | 1 | 1 | 0 | 1 | 3 | 1 | 0 |
| A03 | Kotak Mahindra Bank | completed | Low | Classified | 1 | 1 | 0 | 1 | 3 | 2 | 0 |
| A04 | IDFC FIRST Bank | completed | **Warm** | **Qualified** | 0 | 0 | 0 | 0 | 2 | 1 | 3 |
| A05 | IndusInd Bank | completed | Low | Classified | 1 | 1 | 0 | 1 | 2 | 2 | 0 |
| A06 | YES BANK | completed | Low | Classified | 1 | 1 | 1 | 0 | 3 | 1 | 0 |
| A07 | Federal Bank | completed | Low | Classified | 1 | 0 | 2 | 0 | 5 | 1 | 0 |
| A08 | RBL Bank | completed | Not classified | All Evidence Excluded | 1 | 0 | 0 | 0 | 1 | 0 | 0 |
| A09 | Bandhan Bank | completed | Not classified | All Evidence Excluded | 1 | 0 | 0 | 0 | 2 | 0 | 0 |
| A10 | Ujjivan Small Finance Bank | completed | Needs Review | Insufficient Evidence | 1 | 0 | 1 | 0 | 7 | 0 | 0 |

### Account Intent Distribution
- **Hot**: `0`
- **Warm (`Qualified`)**: `1` (`A04`)
- **Low (`Classified`)**: `6` (`A01`, `A02`, `A03`, `A05`, `A06`, `A07`)
- **Needs Review (`Insufficient Evidence`)**: `1` (`A10`)
- **Not classified (`All Evidence Excluded`)**: `2` (`A08`, `A09`)

## 3. Production Bug Caught & Fixed During Phase 7
- During the initial `Agent Run #5` attempt, `https://webassets.rbl.bank.in/document/pdfs/recruitment.pdf` returned binary PDF bytes containing NUL (`\x00`), triggering `psycopg.DataError: PostgreSQL text fields cannot contain NUL (0x00) bytes`, and the orchestrator's per-account `except` block lacked `db.rollback()`.
- **Fix**:
  - `SafePageFetcher` now skips non-HTML/non-text `Content-Type` responses and strips `\x00` bytes from extracted text/titles.
  - `run_agent_orchestrator` calls `db.rollback()` inside the per-account error handler so one bad account cannot abort the session.

## 4. Decision-Maker Verification Distribution
- **Total candidates stored**: `3` (all `A04` IDFC FIRST Bank)
  - **`Verified`**: `0`
  - **`Partially Verified`**: `1` (`Pankaj Singh`, Chief Human Resources Officer, Tier 2 `peoplematters.in`, dated `2026-08-10`)
  - **`Historical Role`**: `1` (`Adrian Andrade`, outgoing CHRO, `peoplematters.in`)
  - **`Unverified`**: `1` (`Mini Mahindru Kathuria`, undated Tier 3 `thehiringtoday.com`)
- **Verified public business emails**: `0` (`business_email = null`, `public_profile_only`)

## 5. Outreach Validation Cases
| Draft | Lead | Channel | Source | Validation | Status | Notes |
|---|---|---|---|---|---|---|
| `#1` | `L006` | `email` | `openai/gpt-oss-20b` | `needs_review` | `Needs Review` | Caught real `[Your Name]` placeholder |
| `#2` | `L006` | `email` | `deterministic-template` | `valid` | `Generated` | Addressed `Pankaj Singh`; signed off `AssessHub Team` |
| `#3` | `L006` | `linkedin_note` | `deterministic-template` | `valid` | `Generated` | Role-based greeting (`Hello Talent Acquisition team,`) |
| Blocked | `L001` | `email` | Gate check | Blocked | Rejected | `PermissionError: Evidence requires human review...` |

## 6. PostgreSQL Counts (Before → After Phase 7)
Alembic head: **`0007_phase6_dm_outreach`** (non-destructive).

| Table | Before | After |
|---|---:|---:|
| `products` | 6 | 6 |
| `accounts` | 10 | 10 |
| `test_signals` | 12 | 12 |
| `leads` | 24 | **34** |
| `signal_classifications` | 42 | **52** |
| `account_classifications` | 28 | **45** |
| `agent_runs` | 4 | **6** |
| `agent_account_runs` | 9 | **27** |
| `agent_steps` | 38 | **110** |
| `decision_makers` | 3 | 3 |
| `decision_maker_evidence` | 4 | 4 |
| `decision_maker_discovery_runs` | 1 | 1 |
| `outreach_drafts` | 2 | **3** |
| `benchmark_runs` / `benchmark_case_results` | 1 / 12 | 1 / 12 |

## 7. Known Limitations
- Synthetic `T01`–`T12` benchmark (`12/12` deterministic rules) validates rule logic only and does **not** prove general real-world accuracy.
- Groq rate limits / fallback occasionally trigger `deterministic-template` for outreach or deterministic planner fallback during burst runs.
- Binary PDFs are safely skipped rather than parsed for text.
- Browser visual QA remains **BLOCKED** locally because Chrome remote debugging (`DevToolsActivePort`) is unavailable.
- Previously shared `TAVILY_API_KEY` and `GROQ_API_KEY` should be rotated.
