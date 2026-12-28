# AssessHub Technical Demo Guide (5–7 Minutes)

This walkthrough demonstrates the live system using real PostgreSQL 16 data, Tavily search, and Groq (`openai/gpt-oss-20b`) inference.

## 1. Business Problem (30 sec)
- Sales teams targeting Indian banks spend substantial time manually scanning career portals, news, and procurement updates.
- Public hiring signals are scattered, undated, or mixed with low-quality job-alert aggregators.
- Generic outreach disconnected from verifiable evidence wastes recruiter and buyer attention.

## 2. Target Companies & Product Configuration (45 sec)
- Open **Overview** (`/`). Note the live PostgreSQL counters (`10` target banks, `6` AssessHub products, `12` separate synthetic benchmark fixtures).
- Open **Discovery** (`/discovery`) and show product `P01 — High-volume hiring` alongside the imported target banks (`A01`–`A10`) from `docs/AssessHub_Project_1_Starter_Data_Pack.xlsx`.

## 3. Master AI Agent Execution & Dynamic Decisions (90 sec)
- Open **Agent** (`/agent`).
- Select a bounded account scope, set maximum research rounds and queries, and click **Start Agent** (or inspect **Agent Run #4** / **#5**).
- Walk through the persisted **activity timeline**:
  - `get_existing_evidence` checks PostgreSQL first; qualified accounts like **IDFC FIRST Bank (`A04`)** stop immediately without burning API calls.
  - `search_public_signals` uses Tavily only when gaps exist (e.g., missing verified publication dates on `A10`).
  - `validate_evidence` blocks low-credibility aggregators and extracts verbatim quotes and verified dates.
  - `classify_evidence` applies deterministic rules before optional Groq reasoning.
  - `aggregate_account_intelligence` separates account evidence status (`Qualified`, `Insufficient Evidence`, `All Evidence Excluded`, `Classified`) from intent (`Hot`, `Warm`, `Low`, `Needs Review`).

## 4. Inspect Discovered Evidence & Classification (60 sec)
- Open **Leads** (`/leads`).
- Filter by intent (`Warm`, `Low`, `Needs Review`) and open **IDFC FIRST Bank (`L006`)**.
- Show the **exact source URL**, **verbatim excerpt**, **publication date vs retrieval date**, **matched rule**, and **missing evidence**.
- Open **Evaluation** (`/evaluation`) and point out the disclaimer separating the `12/12` synthetic `T01`–`T12` benchmark from the live evidence audit table.

## 5. Decision-Maker Verification & Outreach Studio (90 sec)
- Open **Contacts** (`/decision-makers`).
- Show how verification separates `Partially Verified` (`Pankaj Singh`, Tier 2 `peoplematters.in`, dated `2026-08-10`), `Historical Role` (`Adrian Andrade`, outgoing CHRO), and `Unverified` (`Mini Mahindru Kathuria`, undated Tier 3 `thehiringtoday.com`).
- Point out `business_email = null` (`public_profile_only`) — the system never guesses or fabricates email addresses.
- Open **Outreach** (`/outreach`), select `L006`, compare the **email** and **LinkedIn note** drafts, inspect the **Quality & Grounding Panel**, and demonstrate **Edit**, **Copy**, **Approve**, and **Reject**. Confirm there is **no Send button**.

## 6. Persistent Memory & Responsible AI Safeguards (45 sec)
- Re-running the agent skips duplicate leads (canonical URL + SHA-256 fingerprint) and duplicate email drafts.
- Tool allowlist restricts the agent strictly to 9 approved Python functions — no shell, filesystem, or arbitrary SQL access.
- All drafts require human approval; zero automatic email or LinkedIn delivery exists.
