import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  Activity,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "./services/api";
import "./CompliancePage.css";

type ClientCompliance = {
  client_id: string;
  compliant: boolean;
  violations: string[];
};

type ComplianceData = {
  compliance_breaches: number;
  invariant_checks: number;
  invariant_failures: number;
  rejected_trades: number;
  rejection_reasons: Record<string, number>;
  client_compliance: ClientCompliance[];
  invariant_examples: unknown[];
};

const numberFormat = new Intl.NumberFormat("en-US");
const formatLabel = (value: string) => value.replace(/_/g, " ").toLowerCase();

function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "green",
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  tone?: "green" | "amber" | "blue" | "red";
}) {
  return (
    <article className="compliance-stat-card">
      <div className={`compliance-stat-icon ${tone}`}>{icon}</div>
      <div className="compliance-stat-label">{label}</div>
      <div className="compliance-stat-value">{value}</div>
      <div className="compliance-stat-detail">{detail}</div>
    </article>
  );
}

export default function CompliancePage() {
  const [data, setData] = useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "compliant" | "attention">("all");
  const [search, setSearch] = useState("");

  const loadCompliance = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await api.getCompliance();
      setData(response as unknown as ComplianceData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load compliance data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadCompliance();
  }, [loadCompliance]);

  const clients = data?.client_compliance ?? [];
  const compliantCount = clients.filter((client) => client.compliant).length;
  const attentionCount = clients.length - compliantCount;
  const complianceRate = clients.length ? (compliantCount / clients.length) * 100 : 0;

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return clients.filter((client) => {
      const matchesFilter = filter === "all" ||
        (filter === "compliant" ? client.compliant : !client.compliant);
      const matchesSearch = !query || client.client_id.toLowerCase().includes(query) ||
        client.violations.some((violation) => violation.toLowerCase().includes(query));
      return matchesFilter && matchesSearch;
    });
  }, [clients, filter, search]);

  const reasonData = Object.entries(data?.rejection_reasons ?? {})
    .map(([reason, count]) => ({ reason: formatLabel(reason), count }))
    .sort((a, b) => b.count - a.count);

  const clientChartData = [
    { name: "Compliant", value: compliantCount, color: "#10a66f" },
    { name: "Needs attention", value: attentionCount, color: "#e5a23b" },
  ].filter((item) => item.value > 0);

  return (
    <div className="compliance-page">
      <div className="compliance-toolbar">
        <div className="compliance-live-status">
          <span className="compliance-live-dot" />
          Live compliance data
        </div>
        <button className="compliance-refresh" onClick={() => void loadCompliance(true)} disabled={loading || refreshing}>
          <RefreshCw size={15} className={refreshing ? "spin" : ""} />
          {refreshing ? "Refreshing" : "Refresh data"}
        </button>
      </div>

      {error && (
        <div className="compliance-error">
          <CircleAlert size={17} />
          <span>{error}</span>
          <button onClick={() => void loadCompliance()}>Try again</button>
        </div>
      )}

      <section className="compliance-stats-grid">
        <StatCard label="COMPLIANCE BREACHES" value={loading ? "â€”" : numberFormat.format(data?.compliance_breaches ?? 0)} detail="Recorded policy breaches" icon={<ShieldX size={19} />} tone={(data?.compliance_breaches ?? 0) > 0 ? "red" : "green"} />
        <StatCard label="REJECTED TRADES" value={loading ? "â€”" : numberFormat.format(data?.rejected_trades ?? 0)} detail="Blocked by compliance checks" icon={<AlertTriangle size={19} />} tone={(data?.rejected_trades ?? 0) > 0 ? "amber" : "blue"} />
        <StatCard label="INVARIANT CHECKS" value={loading ? "â€”" : numberFormat.format(data?.invariant_checks ?? 0)} detail="Automated integrity validations" icon={<Activity size={19} />} tone="blue" />
        <StatCard label="INVARIANT FAILURES" value={loading ? "â€”" : numberFormat.format(data?.invariant_failures ?? 0)} detail="Failed integrity validations" icon={<ShieldCheck size={19} />} tone={(data?.invariant_failures ?? 0) > 0 ? "red" : "green"} />
      </section>

      <section className="compliance-insights-grid">
        <article className="compliance-panel compliance-health-panel">
          <div className="compliance-panel-heading">
            <div>
              <h2>Client compliance health</h2>
              <p>Policy status across monitored client accounts</p>
            </div>
            <span className="compliance-heading-icon"><Users size={18} /></span>
          </div>
          {loading ? <div className="compliance-empty">Loading client complianceâ€¦</div> : clients.length ? (
            <div className="compliance-health-content">
              <div className="compliance-donut-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={clientChartData} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="92%" paddingAngle={2} stroke="none">
                      {clientChartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(value) => [value, "Accounts"]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="compliance-donut-center">
                  <strong>{complianceRate.toFixed(0)}%</strong>
                  <span>COMPLIANT</span>
                </div>
              </div>
              <div className="compliance-legend">
                <div><span className="legend-dot green-dot" /><span>Compliant accounts</span><strong>{compliantCount}</strong></div>
                <div><span className="legend-dot amber-dot" /><span>Needs attention</span><strong>{attentionCount}</strong></div>
                <div className="compliance-legend-total"><span>Total monitored</span><strong>{clients.length}</strong></div>
              </div>
            </div>
          ) : <div className="compliance-empty">No client compliance records are available.</div>}
        </article>

        <article className="compliance-panel compliance-reasons-panel">
          <div className="compliance-panel-heading">
            <div>
              <h2>Rejection analysis</h2>
              <p>Trade rejection reasons reported by the engine</p>
            </div>
            <span className="compliance-heading-icon"><AlertTriangle size={18} /></span>
          </div>
          {loading ? <div className="compliance-empty">Loading rejection analysisâ€¦</div> : reasonData.length ? (
            <div className="compliance-reasons-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reasonData} layout="vertical" margin={{ top: 4, right: 18, left: 8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--chart-grid)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="reason" width={125} tick={{ fill: "var(--muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "rgba(16,166,111,.06)" }} />
                  <Bar dataKey="count" name="Rejected trades" fill="#10a66f" radius={[0, 5, 5, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="compliance-empty-state">
              <span className="compliance-empty-icon"><CheckCircle2 size={22} /></span>
              <strong>No rejection reasons recorded</strong>
              <span>The engine has not reported any rejected trades for this run.</span>
            </div>
          )}
        </article>
      </section>

      <section className="compliance-panel compliance-clients-panel">
        <div className="compliance-panel-heading compliance-table-heading">
          <div>
            <h2>Client policy monitoring</h2>
            <p>Account-level compliance status and recorded violations</p>
          </div>
          <div className="compliance-table-tools">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search client or violation" aria-label="Search clients" />
            <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} aria-label="Filter client compliance">
              <option value="all">All accounts</option>
              <option value="compliant">Compliant</option>
              <option value="attention">Needs attention</option>
            </select>
          </div>
        </div>
        <div className="compliance-table-wrap">
          <table className="compliance-table">
            <thead><tr><th>CLIENT ACCOUNT</th><th>POLICY STATUS</th><th>RECORDED VIOLATIONS</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={3} className="compliance-table-message">Loading client recordsâ€¦</td></tr> : filteredClients.length ? filteredClients.map((client) => (
                <tr key={client.client_id}>
                  <td><strong>{client.client_id}</strong></td>
                  <td><span className={`compliance-status-pill ${client.compliant ? "is-compliant" : "needs-attention"}`}><span />{client.compliant ? "Compliant" : "Needs attention"}</span></td>
                  <td>{client.violations.length ? <div className="compliance-violation-list">{client.violations.map((violation, index) => <span key={`${client.client_id}-${index}`}>{formatLabel(violation)}</span>)}</div> : <span className="compliance-no-violations">No violations recorded</span>}</td>
                </tr>
              )) : <tr><td colSpan={3} className="compliance-table-message">No client accounts match this filter.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="compliance-table-footer">Showing {filteredClients.length} of {clients.length} client accounts <span>Source: AEGIS compliance engine</span></div>
      </section>

      <section className="compliance-bottom-grid">
        <article className="compliance-panel compliance-integrity-panel">
          <div className="compliance-panel-heading">
            <div><h2>System integrity</h2><p>Automated invariant monitoring</p></div>
            <span className="compliance-heading-icon"><ShieldCheck size={18} /></span>
          </div>
          <div className="compliance-integrity-summary">
            <div className={`compliance-integrity-indicator ${(data?.invariant_failures ?? 0) === 0 ? "healthy" : "warning"}`}>
              {(data?.invariant_failures ?? 0) === 0 ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
              {(data?.invariant_failures ?? 0) === 0 ? "All checks passed" : "Failures detected"}
            </div>
            <p>{numberFormat.format(data?.invariant_checks ?? 0)} invariant checks Â· {numberFormat.format(data?.invariant_failures ?? 0)} failures</p>
          </div>
          {data?.invariant_examples?.length ? <pre className="compliance-example-block">{JSON.stringify(data.invariant_examples, null, 2)}</pre> : <div className="compliance-no-examples">No invariant failure examples have been reported.</div>}
        </article>
        <article className="compliance-panel compliance-policy-panel">
          <div className="compliance-panel-heading">
            <div><h2>Compliance summary</h2><p>Current engine-reported policy position</p></div>
            <span className="compliance-heading-icon"><ShieldCheck size={18} /></span>
          </div>
          <div className="compliance-summary-row"><span>Monitored client accounts</span><strong>{numberFormat.format(clients.length)}</strong></div>
          <div className="compliance-summary-row"><span>Compliant accounts</span><strong>{numberFormat.format(compliantCount)}</strong></div>
          <div className="compliance-summary-row"><span>Accounts needing attention</span><strong>{numberFormat.format(attentionCount)}</strong></div>
          <div className="compliance-summary-row"><span>Compliance breaches</span><strong>{numberFormat.format(data?.compliance_breaches ?? 0)}</strong></div>
        </article>
      </section>
    </div>
  );
}

