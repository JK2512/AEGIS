import { useMemo, useState } from "react";
import api from "./services/api";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, CheckCircle2,
  Play, RefreshCw, ShieldCheck, Wallet, X,
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

type Metrics = {
  observations: number;
  total_return: number;
  cagr: number;
  annualized_volatility: number;
  maximum_drawdown: number;
  sharpe_ratio: number;
};

type Result = {
  status: string;
  summary: {
    clients: number;
    trading_days: number;
    years: number;
    scenario: string;
    executed_trades: number;
    rejected_trades: number;
    compliance_breaches: number;
    initial_assets: string;
    final_assets: string;
    invariant_checks: number;
    invariant_failures: number;
    rejection_reasons: Record<string, number>;
  };
  aggregate_metrics: Metrics | null;
  client_metrics: Record<string, Metrics>;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: 0,
  }).format(value);

const percent = (value?: number) =>
  value === undefined ? "—" : `${(value * 100).toFixed(2)}%`;

function MetricCard({
  icon, label, value, detail, positive,
}: {
  icon: React.ReactNode; label: string; value: string; detail: string;
  positive?: boolean;
}) {
  return (
    <div className="panel metric-card">
      <div className="metric-top">
        <span className="metric-icon">{icon}</span>
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className={`metric-detail ${positive === true ? "detail-positive" : positive === false ? "detail-negative" : ""}`}>
        {positive === true ? <ArrowUpRight size={14} /> : positive === false ? <ArrowDownRight size={14} /> : null}
        {detail}
      </div>
    </div>
  );
}

function RiskRow({ label, value }: { label: string; value: string }) {
  return <div className="risk-row"><span>{label}</span><strong>{value}</strong></div>;
}

export default function SimulationLab() {
  const [clients, setClients] = useState("50");
  const [tradingDays, setTradingDays] = useState("504");
  const [scenario, setScenario] = useState("BASELINE");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const chartData = useMemo(() => {
    if (!result) return [];
    return Object.entries(result.client_metrics)
      .map(([client, metrics]) => ({
        client: client.replace("client_", "").replace("Client_", ""),
        return: Number((metrics.total_return * 100).toFixed(2)),
      }))
      .sort((a, b) => b.return - a.return);
  }, [result]);

  async function runSimulation() {
    setLoading(true);
    setError("");
    setResult(null);
    const clientCount = Number(clients);
    const dayCount = Number(tradingDays);

    if (!Number.isInteger(clientCount) || clientCount < 1 || clientCount > 500) {
      setError("Enter a whole number of clients between 1 and 500.");
      setLoading(false);
      return;
    }
    if (!Number.isInteger(dayCount) || dayCount < 2 || dayCount > 5000) {
      setError("Enter a whole number of trading days between 2 and 5000.");
      setLoading(false);
      return;
    }

    try {
      const data = await api.runSimulation({
        clients: clientCount,
        trading_days: dayCount,
        initial_cash: 100000,
        scenario,
      });
      setResult(data as unknown as Result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to AEGIS API.");
    } finally {
      setLoading(false);
    }
  }

  function resetView() {
    setResult(null);
    setError("");
  }

  const summary = result?.summary;
  const metrics = result?.aggregate_metrics;
  const initialAssets = summary ? Number(summary.initial_assets) : 0;
  const finalAssets = summary ? Number(summary.final_assets) : 0;
  const netChange = finalAssets - initialAssets;

  return (
    <>
      <section className="simulation-panel">
        <div className="simulation-intro">
          <div className="simulation-icon"><BarChart3 size={19} /></div>
          <div>
            <h3>Simulation configuration</h3>
            <p>Configure market conditions and execute a portfolio simulation</p>
          </div>
        </div>
        <div className="simulation-fields">
          <label>
            CLIENT ACCOUNTS
            <input type="number" min="1" max="500" value={clients}
              onChange={(e) => setClients(e.target.value)} placeholder="Enter clients" />
          </label>
          <label>
            TRADING DAYS
            <input type="number" min="2" max="5000" value={tradingDays}
              onChange={(e) => setTradingDays(e.target.value)} placeholder="Enter trading days" />
          </label>
          <label>
            MARKET SCENARIO
            <select value={scenario} onChange={(e) => setScenario(e.target.value)}>
              <option value="BASELINE">Baseline</option>
              <option value="CRASH">Crash stress</option>
              <option value="VOLATILITY">High volatility</option>
              <option value="RECOVERY">Recovery</option>
            </select>
          </label>
        </div>
        <div className="heading-actions" style={{ marginTop: 18 }}>
          <button className="secondary-button" onClick={resetView} disabled={loading}>
            <RefreshCw size={16} /> Reset results
          </button>
          <button className="primary-button" onClick={runSimulation} disabled={loading}>
            {loading ? <RefreshCw className="spin" size={16} /> : <Play size={16} fill="currentColor" />}
            {loading ? "Running simulation" : "Run simulation"}
          </button>
        </div>
      </section>

      {error && <div className="error-banner"><X size={17} />{error}</div>}

      <div className="section-title-row">
        <div>
          <h2>Simulation results</h2>
          <p>Execution outcomes and performance from the AEGIS simulation engine</p>
        </div>
        {summary && <span className="run-label"><CheckCircle2 size={14} /> SIMULATION COMPLETED</span>}
      </div>

      <section className="metrics-grid">
        <MetricCard icon={<Wallet size={18} />} label="TOTAL ASSETS"
          value={summary ? money(finalAssets) : "—"}
          detail={summary ? `${summary.clients} client accounts` : "Run a simulation to populate"} />
        <MetricCard icon={<Activity size={18} />} label="NET CHANGE"
          value={summary ? `${netChange >= 0 ? "+" : ""}${money(netChange)}` : "—"}
          detail={summary ? `${percent(metrics?.total_return)} total return` : "Awaiting simulation"}
          positive={summary ? netChange >= 0 : undefined} />
        <MetricCard icon={<BarChart3 size={18} />} label="ANNUALIZED RETURN"
          value={percent(metrics?.cagr)}
          detail={metrics ? `${percent(metrics.annualized_volatility)} annualized volatility` : "Awaiting simulation"} />
        <MetricCard icon={<ShieldCheck size={18} />} label="COMPLIANCE BREACHES"
          value={summary ? String(summary.compliance_breaches) : "—"}
          detail={summary ? `${summary.invariant_failures} invariant failures` : "Awaiting simulation"}
          positive={summary ? summary.compliance_breaches === 0 : undefined} />
      </section>

      <section className="content-grid">
        <div className="panel performance-panel">
          <div className="panel-heading">
            <div><h3>Client performance</h3><p>Return by client account</p></div>
            <span className="panel-tag">INDIVIDUAL RETURNS</span>
          </div>
          {chartData.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="client" tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `${v}%`} tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => [`${value}%`, "Return"]}
                    contentStyle={{ background: "var(--panel)", border: "1px solid var(--border)", borderRadius: 10, color: "var(--text)" }} />
                  <Bar dataKey="return" fill="#10B981" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty">
              <div className="empty-chart-icon"><BarChart3 size={25} /></div>
              <strong>No performance data yet</strong>
              <span>Configure your simulation and run it to see client-level returns here.</span>
            </div>
          )}
          {chartData.length > 0 && <div className="chart-footer"><span>{chartData.length} client accounts</span><span>Source: AEGIS engine</span></div>}
        </div>

        <div className="right-column">
          <div className="panel risk-panel">
            <div className="panel-heading">
              <div><h3>Risk intelligence</h3><p>Portfolio risk indicators</p></div>
              <ShieldCheck size={18} className="panel-icon" />
            </div>
            <RiskRow label="Maximum drawdown" value={percent(metrics?.maximum_drawdown)} />
            <RiskRow label="Annualized volatility" value={percent(metrics?.annualized_volatility)} />
            <RiskRow label="Sharpe ratio" value={metrics ? metrics.sharpe_ratio.toFixed(2) : "—"} />
            <RiskRow label="Invariant checks" value={summary ? summary.invariant_checks.toLocaleString() : "—"} />
          </div>
          <div className="panel activity-panel">
            <div className="panel-heading">
              <div><h3>Execution summary</h3><p>Trading engine activity</p></div>
              <Activity size={18} className="panel-icon" />
            </div>
            <div className="activity-stat"><span>Executed trades</span><strong>{summary ? summary.executed_trades.toLocaleString() : "—"}</strong></div>
            <div className="activity-stat"><span>Rejected trades</span><strong>{summary ? summary.rejected_trades.toLocaleString() : "—"}</strong></div>
            <div className="activity-stat"><span>Initial assets</span><strong>{summary ? money(initialAssets) : "—"}</strong></div>
            <div className="activity-stat"><span>Final assets</span><strong>{summary ? money(finalAssets) : "—"}</strong></div>
          </div>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="panel integrity-panel">
          <div className="panel-heading">
            <div><h3>System integrity</h3><p>Automated invariant monitoring</p></div>
            <CheckCircle2 size={18} className="panel-icon green-icon" />
          </div>
          <div className="integrity-content">
            <div className="integrity-score">
              {summary ? (summary.invariant_failures === 0 ? "100%" : "—") : "—"}
              <span>INTEGRITY STATUS</span>
            </div>
            <div className="integrity-details">
              <div><span>Invariant checks</span><strong>{summary ? summary.invariant_checks.toLocaleString() : "—"}</strong></div>
              <div><span>Failures detected</span><strong>{summary ? summary.invariant_failures : "—"}</strong></div>
              <div><span>Compliance breaches</span><strong>{summary ? summary.compliance_breaches : "—"}</strong></div>
            </div>
          </div>
        </div>
        <div className="panel engine-panel">
          <div className="panel-heading">
            <div><h3>Simulation configuration</h3><p>Parameters used for this run</p></div>
            <Activity size={18} className="panel-icon" />
          </div>
          <div className="activity-stat"><span>Client accounts</span><strong>{summary ? summary.clients : "—"}</strong></div>
          <div className="activity-stat"><span>Trading days</span><strong>{summary ? summary.trading_days.toLocaleString() : "—"}</strong></div>
          <div className="activity-stat"><span>Scenario</span><strong>{summary ? summary.scenario : "—"}</strong></div>
          <div className="activity-stat"><span>Simulation horizon</span><strong>{summary ? `${summary.years} years` : "—"}</strong></div>
        </div>
      </section>
    </>
  );
}
