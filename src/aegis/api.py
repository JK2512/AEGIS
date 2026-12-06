
from __future__ import annotations

from dataclasses import asdict
from decimal import Decimal
from threading import RLock
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .simulation import PortfolioSimulation


app = FastAPI(
    title="AEGIS Portfolio Intelligence API",
    description="API for the AEGIS autonomous portfolio management platform.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_simulation_lock = RLock()

# The most recent simulation is held in memory.
# Audit records are run-scoped, not permanent storage.
app.state.latest_simulation = None
app.state.latest_summary = None


class SimulationRequest(BaseModel):
    clients: int = Field(default=50, ge=1, le=500, strict=True)
    trading_days: int = Field(default=504, ge=2, le=5000, strict=True)
    initial_cash: Decimal = Field(default=Decimal("100000"), gt=0)
    scenario: str = "BASELINE"


def _decimal_string(value: Any) -> str:
    return str(Decimal(str(value)))


def _serialize_metrics(metrics: Any) -> dict | None:
    if metrics is None:
        return None

    return asdict(metrics)


def _serialize_policy(policy: Any) -> dict:
    return {
        "client_id": policy.client_id,
        "risk_profile": policy.risk_profile,
        "max_asset_risk": policy.max_asset_risk,
        "max_single_asset_pct": _decimal_string(
            policy.max_single_asset_pct
        ),
        "min_cash_pct": _decimal_string(
            policy.min_cash_pct
        ),
        "allowed_asset_types": sorted(
            policy.allowed_asset_types
        ),
        "allowed_symbols": sorted(
            policy.allowed_symbols
        ),
        "prohibited_symbols": sorted(
            policy.prohibited_symbols
        ),
        "target_allocations": [
            {
                "symbol": symbol,
                "weight": _decimal_string(weight),
            }
            for symbol, weight in policy.target_allocations
        ],
    }


def _serialize_portfolio(
    book: Any,
    prices: dict,
    valuator: Any,
) -> dict:
    portfolio = book.portfolio
    valuation = valuator.value(portfolio, prices)

    holdings = []

    for symbol, quantity in sorted(portfolio.holdings.items()):
        holdings.append(
            {
                "symbol": symbol,
                "quantity": _decimal_string(quantity),
                "price": _decimal_string(prices[symbol]),
                "market_value": _decimal_string(
                    valuation.asset_values[symbol]
                ),
                "weight": _decimal_string(
                    valuation.asset_weights[symbol]
                ),
            }
        )

    return {
        "client_id": portfolio.client_id,
        "cash": _decimal_string(valuation.cash_value),
        "cash_weight": _decimal_string(valuation.cash_weight),
        "total_value": _decimal_string(valuation.total_value),
        "version": portfolio.version,
        "holdings": holdings,
    }


def _serialize_audit_records(simulation: Any) -> list[dict]:
    records = []

    for client_id in sorted(simulation.books):
        book = simulation.books[client_id]

        for record in book.audit_log:
            records.append(
                {
                    "transaction_id": record.transaction_id,
                    "client_id": record.client_id,
                    "outcome": record.outcome,
                    "violations": list(record.violations),
                    "portfolio_version": record.portfolio_version,
                }
            )

    return records


def _build_dashboard_data(simulation: Any) -> dict:
    """Serialize the actual state left by a completed simulation."""

    summary = simulation.run_summary if hasattr(
        simulation, "run_summary"
    ) else None

    books = getattr(simulation, "books", {})
    trading_days = getattr(simulation, "trading_days", 0)
    market_agent = getattr(simulation, "market_agent", None)
    valuator = getattr(simulation, "valuator", None)

    clients = []
    portfolios = []
    client_compliance = []

    if books and market_agent and valuator:
        final_prices = market_agent.prices_on_day(
            trading_days - 1
        )

        for client_id in sorted(books):
            book = books[client_id]

            clients.append(
                _serialize_policy(book.policy)
            )

            portfolios.append(
                _serialize_portfolio(
                    book,
                    final_prices,
                    valuator,
                )
            )

            violations = simulation.invariant_monitor.verify(
                book.portfolio,
                book.policy,
                final_prices,
            )

            client_compliance.append(
                {
                    "client_id": client_id,
                    "compliant": len(violations) == 0,
                    "violations": list(violations),
                }
            )

    return {
        "clients": clients,
        "portfolios": portfolios,
        "trades": _serialize_audit_records(simulation)
        if books else [],
        "client_compliance": client_compliance,
        "market_prices": {
            symbol: _decimal_string(price)
            for symbol, price in (
                final_prices.items()
                if books and market_agent and valuator
                else []
            )
        },
    }


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "application": "AEGIS",
        "version": "2.0.0",
    }


@app.post("/api/simulations/run")
def run_simulation(request: SimulationRequest):
    try:
        with _simulation_lock:
            simulation = PortfolioSimulation(
                clients=request.clients,
                trading_days=request.trading_days,
                initial_cash=request.initial_cash,
                scenario=request.scenario,
            )

            result = simulation.run()

            dashboard_data = _build_dashboard_data(simulation)

            # Publish only after the complete run and serialization succeed.
            app.state.latest_simulation = simulation
            app.state.latest_summary = result
            app.state.latest_dashboard_data = dashboard_data

        return {
            "status": "completed",
            "summary": {
                "clients": result.clients,
                "trading_days": result.trading_days,
                "years": result.years,
                "scenario": result.scenario,
                "executed_trades": result.executed_trades,
                "rejected_trades": result.rejected_trades,
                "compliance_breaches": result.compliance_breaches,
                "initial_assets": _decimal_string(
                    result.initial_assets
                ),
                "final_assets": _decimal_string(
                    result.final_assets
                ),
                "invariant_checks": result.invariant_checks,
                "invariant_failures": result.invariant_failures,
                "rejection_reasons": dict(
                    result.rejection_reasons
                ),
            },
            "aggregate_metrics": _serialize_metrics(
                result.aggregate_metrics
            ),
            "client_metrics": {
                client_id: _serialize_metrics(metrics)
                for client_id, metrics in result.client_metrics
            },
            **dashboard_data,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Simulation failed unexpectedly.",
        ) from exc


def _require_simulation():
    simulation = app.state.latest_simulation

    if simulation is None:
        raise HTTPException(
            status_code=409,
            detail="Run a simulation before requesting dashboard data.",
        )

    return simulation


@app.get("/api/clients")
def get_clients():
    _require_simulation()

    return {
        "clients": app.state.latest_dashboard_data["clients"]
    }


@app.get("/api/clients/{client_id}")
def get_client(client_id: str):
    simulation = _require_simulation()
    data = app.state.latest_dashboard_data

    client = next(
        (
            item
            for item in data["clients"]
            if item["client_id"] == client_id
        ),
        None,
    )

    if client is None:
        raise HTTPException(
            status_code=404,
            detail="Client not found.",
        )

    portfolio = next(
        (
            item
            for item in data["portfolios"]
            if item["client_id"] == client_id
        ),
        None,
    )

    metrics = dict(
        simulation.run_summary.client_metrics
    ) if hasattr(simulation, "run_summary") else {}

    if not metrics:
        latest_summary = app.state.latest_summary
        metrics = dict(latest_summary.client_metrics)

    compliance = next(
        (
            item
            for item in data["client_compliance"]
            if item["client_id"] == client_id
        ),
        None,
    )

    trades = [
        trade
        for trade in data["trades"]
        if trade["client_id"] == client_id
    ]

    return {
        "client": client,
        "portfolio": portfolio,
        "performance": _serialize_metrics(
            metrics.get(client_id)
        ),
        "compliance": compliance,
        "trades": trades,
    }


@app.get("/api/portfolios")
def get_portfolios():
    _require_simulation()

    return {
        "portfolios": app.state.latest_dashboard_data[
            "portfolios"
        ]
    }


@app.get("/api/portfolios/{client_id}")
def get_portfolio(client_id: str):
    _require_simulation()

    portfolio = next(
        (
            item
            for item in app.state.latest_dashboard_data[
                "portfolios"
            ]
            if item["client_id"] == client_id
        ),
        None,
    )

    if portfolio is None:
        raise HTTPException(
            status_code=404,
            detail="Portfolio not found.",
        )

    return {"portfolio": portfolio}


@app.get("/api/trades")
def get_trades():
    _require_simulation()

    trades = app.state.latest_dashboard_data["trades"]

    return {
        "total": len(trades),
        "trades": trades,
    }


@app.get("/api/compliance")
def get_compliance():
    simulation = _require_simulation()
    data = app.state.latest_dashboard_data
    summary = app.state.latest_summary

    return {
        "compliance_breaches": summary.compliance_breaches,
        "invariant_checks": summary.invariant_checks,
        "invariant_failures": summary.invariant_failures,
        "rejected_trades": summary.rejected_trades,
        "rejection_reasons": dict(summary.rejection_reasons),
        "client_compliance": data["client_compliance"],
        "invariant_examples": [
            {
                "client_id": client_id,
                "violations": list(violations),
            }
            for client_id, violations in getattr(
                simulation,
                "invariant_examples",
                [],
            )
        ],
    }


@app.get("/api/analytics")
def get_analytics():
    _require_simulation()

    summary = app.state.latest_summary

    return {
        "aggregate_metrics": _serialize_metrics(
            summary.aggregate_metrics
        ),
        "client_metrics": {
            client_id: _serialize_metrics(metrics)
            for client_id, metrics in summary.client_metrics
        },
    }
