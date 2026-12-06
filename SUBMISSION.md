# Problem 5 — Autonomous Portfolio Management System

**Candidate Name:** Jiya  
**Institution & Roll Identifier:** Vellore Institute of Technology, Bhopal | 23BCE11153  
**GitHub Repository:** https://github.com/JK2512/AEGIS  
**Target Commit Hash:** `[FINAL COMMIT SHA — TO BE UPDATED BEFORE SUBMISSION]`

## 1. Problem Definition

AEGIS addresses autonomous portfolio management across 50 independent client accounts over a simulated two-year horizon (504 trading days). Each client has individual investment policies, asset restrictions, risk limits, and cash requirements. The objective is to coordinate portfolio decisions while enforcing compliance and preventing unsuitable trades.

## 2. Solution Approach with Use Case

AEGIS uses a modular, multi-agent architecture.

1. Client policies and asset metadata establish investment constraints.
2. Portfolio-management agents generate trade proposals.
3. The rebalancing engine coordinates allocation adjustments.
4. The compliance engine evaluates proposals against client policies and portfolio constraints.
5. Approved trades proceed through controlled portfolio execution.
6. Valuation and invariant monitoring evaluate the resulting portfolio state.
7. Simulation results are exposed through the API and dashboard.

**Use case:** Managing multiple clients with different risk profiles while processing portfolio decisions across 504 simulated trading days.

**Trade-off:** Deterministic simulation and explicit policy validation are prioritized over unrestricted decision flexibility to improve reproducibility and auditability.

## 3. User Interface Design

The React and TypeScript dashboard provides a centralized interface for portfolio operations, client information, simulation controls, performance metrics, and compliance status. FastAPI exposes backend functionality, while Docker Compose coordinates the frontend and API services.

## 4. System Architecture & Technical Approach

**Technology:** Python 3.10.11, FastAPI, React, TypeScript, Docker, Docker Compose, and Python `unittest`.

The backend separates asset registration, client policies, agents, compliance, portfolio execution, rebalancing, valuation, analytics, and invariant monitoring.

Financial calculations use `Decimal` where precision is required. Portfolio execution uses locking and idempotency controls. Backend dependencies are pinned in `requirements-lock.txt`; frontend dependencies are managed through `package-lock.json` and `npm ci`.

## 5. Invariants, Concurrency & Edge Conditions

The implementation and automated tests address:

- Client-specific asset restrictions and risk constraints.
- Compliance evaluation before trade execution.
- Portfolio execution consistency and duplicate transaction handling.
- Cash, holdings, and allocation constraints.
- Invalid, missing, non-finite, and non-positive historical prices.
- Chronological ordering and malformed historical data.
- Concurrent portfolio access using locking.
- Invariant monitoring during simulation.

The recorded baseline integration test reported zero compliance breaches and zero invariant failures. These results apply to tested simulation scenarios and are not a claim of universal proof for every possible input.

## 6. Empirical Benchmarks & Performance Metrics

**Synthetic baseline configuration:**

| Metric | Recorded Result |
|---|---:|
| Client accounts | 50 |
| Trading days | 504 |
| Simulation horizon | 2 years |
| Initial aggregate assets | $5,000,000 |
| Final simulated assets | $5,263,929.01 |
| Simulated change | +5.28% |
| Executed trades | 7,613 |
| Rejected trades | 0 |
| Compliance breaches | 0 |

**Automated testing:** 198 tests passed in 5.704 seconds in the development environment.

**Historical data validation:** A separate CSV validation exercise processed 5,694 usable trading sessions across 10 mapped assets, covering January 2004 to August 2026. This validates data ingestion and asset mapping, not historical portfolio investment performance.

Results depend on the execution environment and input data. The historical dataset is not bundled with the repository.

## 7. Trade-Off Analysis & Scalability Limits

The architecture prioritizes modularity, deterministic execution, financial precision, and compliance checks. These controls introduce processing overhead compared with unrestricted execution.

At higher workloads, portfolio-state management, invariant-checking frequency, simulation-result serialization, and frontend rendering can become bottlenecks.

Potential improvements include asynchronous simulation workers, partitioned client processing, paginated API responses, incremental dashboard updates, and distributed execution with centralized compliance controls.

## 8. AI Assistance Audit Log

**AI tools used:** ChatGPT and Antigravity.

ChatGPT was used for technical discussions, architecture review, debugging assistance, documentation, and evaluation preparation. Antigravity was used for repository inspection and documentation-related assistance.

**Example of an incorrect AI assumption:**

An AI-generated analysis initially treated successful historical dataset validation as evidence of a completed historical portfolio backtest.

**Technical diagnosis:** Inspection of the historical-data pipeline established that the verified process covered CSV ingestion, chronological validation, price checks, and asset mapping. It did not establish historical portfolio execution or investment performance.

**Correction:** The documentation was revised to distinguish historical-data validation from portfolio backtesting. Unsupported historical performance claims were excluded.

AI-assisted suggestions were reviewed against the implementation and available test results before inclusion.
