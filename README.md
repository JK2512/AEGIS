# AEGIS — Autonomous Portfolio Management System

**Yubi Engineering Campus Challenge — Problem Statement 5**

AEGIS is a multi-agent portfolio management system designed to manage multiple client portfolios under defined investment policies and compliance constraints. It simulates portfolio activity across a two-year trading horizon, with an emphasis on deterministic execution, risk controls, auditability, and invariant verification.

The system is designed around the challenge requirement of managing **50 distinct client accounts over 504 trading days** while preventing compliance breaches and unsuitable trades.

---

## 1. Problem Overview

Managing multiple portfolios requires more than generating buy and sell decisions. Each client can have different investment policies, asset restrictions, risk limits, and cash requirements.

AEGIS addresses this by separating portfolio decision-making, compliance validation, trade execution, portfolio valuation, and invariant monitoring into modular components.

The primary engineering objective is to ensure that every executed trade is validated against the relevant client policy and portfolio constraints.

## 2. Key Features

- **Multi-client simulation:** Supports 50 client portfolios over a simulated two-year horizon.
- **Policy-aware compliance:** Validates trade proposals against client-specific investment policies and asset restrictions.
- **Multi-agent architecture:** Separates portfolio-management responsibilities into modular agents and services.
- **Controlled trade execution:** Uses portfolio-level execution controls and batch processing.
- **Concurrency protection:** Uses locking and idempotency controls in portfolio execution.
- **Financial precision:** Uses Python `Decimal` arithmetic in financial calculations.
- **Invariant monitoring:** Tracks portfolio and compliance-related invariants during simulation.
- **Scenario simulation:** Supports BASELINE, CRASH, VOLATILITY, and RECOVERY scenarios.
- **API and dashboard:** Provides an API and frontend for interacting with simulation and portfolio information.

## 3. System Architecture

AEGIS follows a modular architecture in which each component has a defined responsibility.

### Core components

| Component | Responsibility |
|---|---|
| Asset Registry | Maintains asset metadata used during policy and compliance validation |
| Client Policies | Defines client-specific investment restrictions and limits |
| Agents | Generate portfolio-management decisions and trade proposals |
| Compliance Engine | Evaluates proposed trades against policy and portfolio constraints |
| Portfolio Book | Manages portfolio state and controlled trade execution |
| Rebalancing | Coordinates portfolio rebalancing decisions |
| Valuation | Calculates portfolio values |
| Invariant Monitor | Checks system invariants and records failures |
| Simulation Engine | Coordinates clients, trading days, scenarios, and simulation execution |
| API | Exposes backend functionality |
| Frontend | Provides the portfolio dashboard and user interface |

### Execution flow

```text
Client Accounts
      |
      v
Client Policies & Asset Registry
      |
      v
Portfolio Management Agents
      |
      v
Trade Proposals
      |
      v
Compliance Engine
      |
      +------ Rejected / Recorded
      |
      v
Approved Trade Proposals
      |
      v
Portfolio Book & Execution Controls
      |
      v
Portfolio Valuation
      |
      v
Invariant Monitoring
      |
      v
Simulation Results & API
      |
      v
Frontend Dashboard
```

A proposed trade is evaluated before execution. The compliance layer checks the relevant policy constraints, while portfolio execution controls protect portfolio state during updates.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10.11 |
| API | FastAPI |
| Frontend | React, TypeScript |
| Frontend Build | Vite |
| Backend Container | Docker |
| Frontend Container | Docker, Nginx |
| Orchestration | Docker Compose |
| Backend Dependencies | Pinned in `requirements-lock.txt` |
| Frontend Dependencies | `package-lock.json` with `npm ci` |
| Testing | Python `unittest` |

Financial calculations use `Decimal` where precision is required. The backend dependency versions are pinned, and the frontend uses its lockfile for reproducible installation.

## 5. Repository Structure

```text
AEGIS/
├── src/
│   └── aegis/
│       ├── agents.py
│       ├── compliance.py
│       ├── models.py
│       ├── portfolio.py
│       ├── simulation.py
│       └── __main__.py
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── invariants/
│
├── frontend/
│
├── Dockerfile
├── Dockerfile.api
├── compose.yaml
├── requirements-lock.txt
├── RUN_AEGIS.bat
├── STOP_AEGIS.bat
├── Makefile
├── README.md
└── SUBMISSION.md
```

The tree highlights the main project components. Some test and frontend subdirectories are omitted for readability.

## 6. Installation and Execution

### Prerequisites

- Docker Desktop
- Docker Compose
- Git

### Run the complete application

Clone the repository:

```bash
git clone https://github.com/JK2512/AEGIS.git
cd AEGIS
```

Start the complete application:

```bash
docker compose up --build
```

This command builds the required images and starts the API and frontend services.

### Access the application

| Service | Address |
|---|---|
| Frontend | [http://localhost:8080](http://localhost:8080) |
| API | [http://localhost:8000](http://localhost:8000) |
| API Health Check | [http://localhost:8000/api/health](http://localhost:8000/api/health) |

The frontend service waits for the API health check before starting its dependent service.

To stop the application:

```bash
docker compose down
```

On Windows, the repository also provides:

- `RUN_AEGIS.bat` — starts the application using Docker Compose.
- `STOP_AEGIS.bat` — stops the Docker Compose application.

### Run the simulation directly

For a Python-based simulation run, use Python 3.10.11:

```cmd
set PYTHONPATH=src
py -3.10 -m aegis
```

The default simulation uses 50 clients and 504 trading days.

Custom simulation parameters can be supplied:

```cmd
py -3.10 -m aegis --clients 50 --trading-days 504
```

## 7. Simulation Scenarios

AEGIS supports deterministic simulation scenarios for evaluating portfolio behavior under different market conditions.

| Scenario | Purpose |
|---|---|
| BASELINE | Normal simulated market conditions |
| CRASH | Evaluates behavior under adverse market conditions |
| VOLATILITY | Evaluates behavior under increased market volatility |
| RECOVERY | Evaluates behavior during market recovery |

These scenarios help test the system beyond a single baseline execution.

## 8. Testing and Verification

The project includes unit and integration tests covering core components, execution behavior, compliance validation, simulation behavior, and system invariants.

Run the complete test suite:

```bash
python -m unittest discover -s tests -v
```

**Verified test result:**

```text
Ran 198 tests in 5.704s

OK
```

This result was obtained in the development environment. Execution time may vary with hardware and environment.

The simulation integration tests include a 50-client, 504-trading-day baseline run and scenario checks. They also verify simulation outputs and invariant-monitoring results.

## 9. Performance, Reproducibility and Historical Data Validation

AEGIS uses pinned backend dependencies and a frontend lockfile to improve build reproducibility. The system supports both synthetic market simulations and historical market-data validation.

### 9.1 Standard Simulation Configuration

The standard simulation configuration is:

| Parameter | Value |
|---|---:|
| Client accounts | 50 |
| Trading days | 504 |
| Simulation horizon | 2 years |
| Initial aggregate assets | $5,000,000 |

The baseline integration tests verify the 50-client, 504-trading-day simulation, including simulation outputs and invariant-monitoring results.

### 9.2 Historical Market Dataset

In addition to synthetic simulations, AEGIS was tested using a historical market dataset named `market_history.csv`.

The dataset was used to validate historical data ingestion, date handling, price validation, and asset mapping.

**Dataset profile:**

| Parameter | Result |
|---|---:|
| Dataset | `market_history.csv` |
| Total rows | 5,695 |
| Columns | 83 |
| Start date | 2004-01-02 |
| End date | 2026-08-20 |
| Usable trading sessions | 5,694 |
| Assets mapped | 10 |

The dataset contains historical observations for multiple market instruments, including bonds, treasuries, inflation-protected securities, corporate bonds, equities, international markets, and emerging markets.

### 9.3 Historical Asset Mapping

The historical market tickers are mapped to internal AEGIS asset symbols:

| AEGIS Asset Symbol | Historical Ticker |
|---|---|
| `SIM_BOND` | AGG |
| `SIM_SHORT_TREASURY` | SHY |
| `SIM_TREASURY` | IEF |
| `SIM_TIPS` | TIP |
| `SIM_CORP_BOND` | LQD |
| `SIM_LONG_TREASURY` | TLT |
| `SIM_EQUITY` | SPY |
| `SIM_INTL` | EFA |
| `SIM_EMERGING` | EEM |
| `SIM_GROWTH` | QQQ |

### 9.4 Historical Data Validation

The historical-data pipeline was evaluated for the following conditions:

- Required CSV columns and row structure.
- Valid and chronologically ordered dates.
- Fully blank market-holiday rows.
- Partially missing price values.
- Invalid, non-finite, or non-positive prices.
- Historical ticker-to-asset mapping.
- Date-range filtering.
- Conversion of historical prices to `Decimal`.

The dataset contained one fully blank market-holiday row, resulting in 5,694 usable trading sessions.

These checks help ensure that malformed or incomplete market data is not silently accepted by the historical-data pipeline.

### 9.5 Reproducibility and Limitations

- Backend dependencies are pinned in `requirements-lock.txt`.
- Frontend dependencies are managed through `package-lock.json` and `npm ci`.
- Docker Compose provides a consistent application startup process.
- Synthetic scenarios provide repeatable simulation conditions.
- Historical data validation requires the original CSV input.

**Important:** The historical dataset is not included in the public repository. It must be supplied separately to reproduce the historical-data validation.

Historical data ingestion and validation should not be interpreted as a completed historical portfolio backtest. No historical investment performance claim is made in this section.

Performance measurements depend on hardware, Docker configuration, dependency versions, and input data. The recorded unit-test execution time is not a Docker clean-build benchmark.

## 10. Engineering Considerations

AEGIS makes several architectural choices to prioritize correctness and maintainability:

- **Separation of responsibilities:** Compliance, portfolio execution, valuation, and simulation are independent modules.
- **Policy enforcement:** Trade proposals are checked against client-specific constraints.
- **Controlled state updates:** Portfolio execution uses locking and idempotency controls.
- **Financial precision:** Decimal arithmetic is used in financial calculations.
- **Invariant verification:** Tests and monitoring validate important system properties.
- **Reproducible setup:** Dependency lockfiles and Docker Compose reduce environment-specific setup differences.

## 11. Known Scope and Limitations

- Historical simulation requires an externally supplied compatible dataset.
- The frontend and API are intended as a demonstration and evaluation interface, not a production brokerage platform.
- Performance depends on hardware, workload size, and deployment environment.
- The current automated test suite does not represent complete end-to-end coverage of every frontend interaction or API endpoint.

---

## Challenge Alignment

AEGIS is developed for **Yubi Engineering Campus Challenge — Problem Statement 5: Autonomous Portfolio Management System**.

The system focuses on multi-client portfolio simulation, policy-aware trade validation, controlled execution, and automated invariant testing.

**Repository:** [https://github.com/JK2512/AEGIS](https://github.com/JK2512/AEGIS)
