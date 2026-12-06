
import { useEffect, useMemo, useState } from "react";
import {
  Search, Users, Wallet, ShieldCheck, TrendingUp,
  RefreshCw, ChevronRight, AlertCircle, CheckCircle2,
  Activity, BriefcaseBusiness,
} from "lucide-react";
import {
  Cell, Pie, PieChart, ResponsiveContainer, Tooltip,
} from "recharts";
import api from "./services/api";
import "./ClientsPage.css";

type Allocation = {
  symbol: string;
  weight: string;
};

type Client = {
  client_id: string;
  risk_profile: string;
  max_asset_risk: number;
  max_single_asset_pct: string;
  min_cash_pct: string;
  allowed_asset_types: string[];
  allowed_symbols: string[];
  prohibited_symbols: string[];
  target_allocations: Allocation[];
};

type Holding = {
  symbol: string;
  quantity: string;
  price: string;
  market_value: string;
  weight: string;
};

type Performance = {
  observations: number;
  total_return: number;
  cagr: number;
  annualized_volatility: number;
  maximum_drawdown: number;
  sharpe_ratio: number;
};

type Trade = {
  transaction_id: string;
  client_id: string;
  outcome: string;
  violations: string[];
  portfolio_version: number;
};

type ClientDetail = {
  client: Client;
  portfolio: {
    client_id: string;
    cash: string;
    cash_weight: string;
    total_value: string;
    version: number;
    holdings: Holding[];
  };
  performance: Performance;
  compliance: {
    client_id: string;
    compliant: boolean;
    violations: string[];
  };
  trades: Trade[];
};

const palette = [
  "#10b981", "#38bdf8", "#a78bfa", "#f59e0b",
  "#f472b6", "#22c55e", "#60a5fa", "#fb7185",
  "#2dd4bf", "#c084fc",
];

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const percent = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

function riskClass(profile: string) {
  return profile.toLowerCase();
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [loadingClients, setLoadingClients] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState("");

  async function loadClients() {
    setLoadingClients(true);
    setError("");

    try {
      const response = await api.getClients() as unknown as {
        clients: Client[];
      };

      const rows = Array.isArray(response.clients)
        ? response.clients
        : [];

      setClients(rows);

      if (rows.length > 0) {
        setSelectedId((current) =>
          rows.some((client) => client.client_id === current)
            ? current
            : rows[0].client_id
        );
      } else {
        setSelectedId("");
        setDetail(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load client directory."
      );
    } finally {
      setLoadingClients(false);
    }
  }

  async function loadClientDetail(clientId: string) {
    if (!clientId) return;

    setLoadingDetail(true);
    setError("");

    try {
      const response = await api.getClient(clientId) as unknown as ClientDetail;
      setDetail(response);
    } catch (err) {
      setDetail(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load client details."
      );
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    void loadClients();
  }, []);

  useEffect(() => {
    if (selectedId) {
      void loadClientDetail(selectedId);
    }
  }, [selectedId]);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();

    return clients.filter((client) => {
      const matchesSearch =
        client.client_id.toLowerCase().includes(query) ||
        client.risk_profile.toLowerCase().includes(query);

      const matchesRisk =
        riskFilter === "ALL" || client.risk_profile === riskFilter;

      return matchesSearch && matchesRisk;
    });
  }, [clients, search, riskFilter]);

  const portfolio = detail?.portfolio;
  const performance = detail?.performance;
  const holdings = portfolio?.holdings ?? [];

  return (
    <div className="clients-page">
      <div className="clients-heading">
        <div>
          <div className="clients-eyebrow">
            <span /> ACCOUNT MANAGEMENT
          </div>
          <h2>Client directory</h2>
          <p>Client mandates, portfolio exposure and account-level oversight.</p>
        </div>

        <button
          className="clients-refresh"
          onClick={() => void loadClients()}
          disabled={loadingClients}
        >
          <RefreshCw size={15} className={loadingClients ? "spin" : ""} />
          Refresh directory
        </button>
      </div>

      {error && (
        <div className="clients-error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      <div className="clients-layout">
        <section className="clients-directory panel">
          <div className="clients-directory-top">
            <div>
              <h3>Accounts</h3>
              <p>{clients.length} registered client accounts</p>
            </div>
            <span className="clients-count">
              <Users size={14} />
              {clients.length}
            </span>
          </div>

          <div className="clients-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search client or risk profile..."
              aria-label="Search clients"
            />
          </div>

          <div className="clients-filters">
            {["ALL", "CONSERVATIVE", "MODERATE", "GROWTH"].map((risk) => (
              <button
                key={risk}
                className={riskFilter === risk ? "filter-active" : ""}
                onClick={() => setRiskFilter(risk)}
              >
                {risk === "ALL" ? "All" : risk.charAt(0) + risk.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="client-list">
            {loadingClients ? (
              <div className="clients-empty">
                <RefreshCw className="spin" size={20} />
                <span>Loading client accounts...</span>
              </div>
            ) : filteredClients.length === 0 ? (
              <div className="clients-empty">
                <Users size={22} />
                <span>No matching clients found.</span>
              </div>
            ) : (
              filteredClients.map((client) => (
                <button
                  key={client.client_id}
                  className={`client-list-item ${
                    selectedId === client.client_id ? "client-selected" : ""
                  }`}
                  onClick={() => setSelectedId(client.client_id)}
                >
                  <span className="client-avatar">
                    {client.client_id.slice(-3)}
                  </span>

                  <span className="client-list-copy">
                    <strong>{client.client_id}</strong>
                    <span>{client.max_asset_risk} / 5 risk ceiling</span>
                  </span>

                  <span className={`risk-badge ${riskClass(client.risk_profile)}`}>
                    {client.risk_profile}
                  </span>

                  <ChevronRight size={15} className="client-chevron" />
                </button>
              ))
            )}
          </div>
        </section>

        <section className="client-detail-area">
          {loadingDetail ? (
            <div className="panel client-loading">
              <RefreshCw className="spin" size={22} />
              <span>Loading account details...</span>
            </div>
          ) : detail ? (
            <>
              <div className="client-profile panel">
                <div className="client-profile-main">
                  <div className="client-profile-avatar">
                    {detail.client.client_id.slice(-3)}
                  </div>
                  <div>
                    <div className="client-profile-id">
                      CLIENT ACCOUNT
                    </div>
                    <h3>{detail.client.client_id}</h3>
                    <span className={`risk-badge ${riskClass(detail.client.risk_profile)}`}>
                      {detail.client.risk_profile} PROFILE
                    </span>
                  </div>
                </div>

                <div className={`compliance-indicator ${
                  detail.compliance.compliant ? "compliant" : "non-compliant"
                }`}>
                  {detail.compliance.compliant
                    ? <CheckCircle2 size={16} />
                    : <AlertCircle size={16} />}
                  {detail.compliance.compliant ? "Compliant" : "Review required"}
                </div>
              </div>

              <div className="client-metrics-grid">
                <ClientMetric
                  icon={<Wallet size={17} />}
                  label="PORTFOLIO VALUE"
                  value={portfolio ? money(Number(portfolio.total_value)) : "—"}
                  detail="Current account valuation"
                />
                <ClientMetric
                  icon={<TrendingUp size={17} />}
                  label="TOTAL RETURN"
                  value={performance ? percent(performance.total_return) : "—"}
                  detail="Simulation period"
                />
                <ClientMetric
                  icon={<Activity size={17} />}
                  label="ANNUALIZED VOLATILITY"
                  value={performance ? percent(performance.annualized_volatility) : "—"}
                  detail="Observed volatility"
                />
                <ClientMetric
                  icon={<ShieldCheck size={17} />}
                  label="CASH WEIGHT"
                  value={portfolio ? percent(Number(portfolio.cash_weight)) : "—"}
                  detail={portfolio ? `${money(Number(portfolio.cash))} available cash` : "—"}
                />
              </div>

              <div className="client-detail-grid">
                <section className="panel client-holdings-panel">
                  <div className="clients-panel-heading">
                    <div>
                      <h3>Portfolio holdings</h3>
                      <p>Current asset allocation by market value</p>
                    </div>
                    <BriefcaseBusiness size={17} />
                  </div>

                  {holdings.length > 0 ? (
                    <>
                      <div className="holdings-chart">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={holdings.map((holding) => ({
                                name: holding.symbol,
                                value: Number(holding.market_value),
                              }))}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="58%"
                              outerRadius="82%"
                              paddingAngle={3}
                              stroke="none"
                            >
                              {holdings.map((holding, index) => (
                                <Cell
                                  key={holding.symbol}
                                  fill={palette[index % palette.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(value) => money(Number(value))}
                              contentStyle={{
                                background: "var(--panel)",
                                border: "1px solid var(--border)",
                                borderRadius: 8,
                                color: "var(--text)",
                              }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="holdings-chart-center">
                          <strong>{holdings.length}</strong>
                          <span>ASSETS</span>
                        </div>
                      </div>

                      <div className="holdings-legend">
                        {holdings.map((holding, index) => (
                          <div className="holding-row" key={holding.symbol}>
                            <span
                              className="holding-dot"
                              style={{ background: palette[index % palette.length] }}
                            />
                            <span className="holding-symbol">{holding.symbol}</span>
                            <strong>{percent(Number(holding.weight))}</strong>
                            <span className="holding-value">
                              {money(Number(holding.market_value))}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="clients-empty">No holdings returned by the API.</div>
                  )}
                </section>

                <section className="panel client-performance-panel">
                  <div className="clients-panel-heading">
                    <div>
                      <h3>Performance & risk</h3>
                      <p>Account-level simulation metrics</p>
                    </div>
                    <TrendingUp size={17} />
                  </div>

                  <div className="performance-metric">
                    <span>Annualized return (CAGR)</span>
                    <strong>{performance ? percent(performance.cagr) : "—"}</strong>
                  </div>
                  <div className="performance-metric">
                    <span>Maximum drawdown</span>
                    <strong>{performance ? percent(performance.maximum_drawdown) : "—"}</strong>
                  </div>
                  <div className="performance-metric">
                    <span>Sharpe ratio</span>
                    <strong>{performance ? performance.sharpe_ratio.toFixed(2) : "—"}</strong>
                  </div>
                  <div className="performance-metric">
                    <span>Observations</span>
                    <strong>{performance?.observations ?? "—"}</strong>
                  </div>

                  <div className="mandate-divider" />
                  <h4>Investment mandate</h4>
                  <div className="performance-metric">
                    <span>Maximum single asset</span>
                    <strong>{percent(Number(detail.client.max_single_asset_pct))}</strong>
                  </div>
                  <div className="performance-metric">
                    <span>Minimum cash reserve</span>
                    <strong>{percent(Number(detail.client.min_cash_pct))}</strong>
                  </div>
                  <div className="performance-metric">
                    <span>Maximum asset risk</span>
                    <strong>{detail.client.max_asset_risk} / 5</strong>
                  </div>
                  <div className="mandate-assets">
                    <span>Permitted asset types</span>
                    <div>
                      {detail.client.allowed_asset_types.map((type) => (
                        <span key={type}>{type}</span>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              <section className="panel client-trades-panel">
                <div className="clients-panel-heading">
                  <div>
                    <h3>Recent trading activity</h3>
                    <p>Transactions associated with this client account</p>
                  </div>
                  <span className="trade-count">{detail.trades.length} records</span>
                </div>

                {detail.trades.length > 0 ? (
                  <div className="client-trades-table-wrap">
                    <table className="client-trades-table">
                      <thead>
                        <tr>
                          <th>TRANSACTION ID</th>
                          <th>OUTCOME</th>
                          <th>PORTFOLIO VERSION</th>
                          <th>VIOLATIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.trades.slice().reverse().map((trade) => (
                          <tr key={trade.transaction_id}>
                            <td className="transaction-id">{trade.transaction_id}</td>
                            <td>
                              <span className="trade-outcome">{trade.outcome}</span>
                            </td>
                            <td>v{trade.portfolio_version}</td>
                            <td>{trade.violations.length}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="clients-empty">No trade records for this account.</div>
                )}
              </section>
            </>
          ) : (
            <div className="panel client-loading">
              <Users size={24} />
              <span>Select a client account to inspect its details.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ClientMetric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="panel client-metric-card">
      <div className="client-metric-top">
        <span>{icon}</span>
        <label>{label}</label>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}
