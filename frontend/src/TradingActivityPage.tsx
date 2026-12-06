
import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import api from "./services/api";

type Trade = {
  transaction_id: string;
  client_id: string;
  outcome: string;
  violations: string[];
  portfolio_version: number;
};

const COLORS = ["#10b981", "#ef4444", "#6366f1", "#f59e0b", "#06b6d4"];

const styles: Record<string, React.CSSProperties> = {
  page: {
    padding: "28px",
    color: "#e5e7eb",
    minHeight: "100%",
    background: "#0b1120",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 26,
  },
  heading: {
    fontSize: 27,
    fontWeight: 700,
    color: "#f8fafc",
    margin: 0,
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 7,
  },
  select: {
    background: "#111c30",
    border: "1px solid #334155",
    color: "#f8fafc",
    padding: "11px 14px",
    borderRadius: 9,
    minWidth: 180,
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 16,
    marginBottom: 22,
  },
  card: {
    background: "#111c30",
    border: "1px solid #263449",
    borderRadius: 13,
    padding: 20,
  },
  cardLabel: {
    fontSize: 12,
    color: "#94a3b8",
    margin: 0,
  },
  cardValue: {
    fontSize: 27,
    color: "#f8fafc",
    margin: "12px 0 5px",
  },
  cardNote: {
    fontSize: 11,
    color: "#64748b",
    margin: 0,
  },
  chartGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 18,
    marginBottom: 22,
  },
  panel: {
    background: "#111c30",
    border: "1px solid #263449",
    borderRadius: 13,
    padding: 21,
    minWidth: 0,
    marginBottom: 20,
  },
  panelTitle: {
    fontSize: 17,
    color: "#f8fafc",
    margin: 0,
  },
  panelSubtitle: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 7,
  },
  chart: {
    width: "100%",
    height: 270,
    marginTop: 15,
  },
  tableWrapper: {
    overflowX: "auto",
    marginTop: 18,
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left",
    whiteSpace: "nowrap",
  },
  th: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: 500,
    padding: "13px 14px",
    borderBottom: "1px solid #334155",
  },
  td: {
    color: "#e2e8f0",
    fontSize: 12,
    padding: "15px 14px",
    borderBottom: "1px solid #1e293b",
  },
  badge: {
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: 20,
    fontSize: 10,
    fontWeight: 700,
  },
  empty: {
    color: "#94a3b8",
    textAlign: "center",
    padding: 35,
  },
  search: {
    background: "#0b1120",
    border: "1px solid #334155",
    borderRadius: 8,
    padding: "10px 12px",
    color: "#f8fafc",
    width: "100%",
    maxWidth: 280,
    boxSizing: "border-box",
  },
  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 15,
  },
};

const getOutcomeColor = (outcome: string) => {
  const value = outcome.toUpperCase();

  if (
    value.includes("REJECT") ||
    value.includes("FAIL") ||
    value.includes("DENY")
  ) {
    return "#ef4444";
  }

  if (
    value.includes("EXECUT") ||
    value.includes("APPROV") ||
    value.includes("SUCCESS")
  ) {
    return "#10b981";
  }

  return "#6366f1";
};

function SummaryCard({
  label,
  value,
  note,
}: {
  label: string;
  value: string | number;
  note: string;
}) {
  return (
    <div style={styles.card}>
      <p style={styles.cardLabel}>{label}</p>
      <h2 style={styles.cardValue}>{value}</h2>
      <p style={styles.cardNote}>{note}</p>
    </div>
  );
}

export default function TradingActivityPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadTrades() {
      try {
        setLoading(true);
        setError("");

        const response = await api.getTrades() as {
          total?: number;
          trades?: Trade[];
        };

        if (!cancelled) {
          setTrades(
            Array.isArray(response.trades) ? response.trades : []
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load trading activity."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrades();

    return () => {
      cancelled = true;
    };
  }, []);

  const clients = useMemo(
    () => [...new Set(trades.map((trade) => trade.client_id))].sort(),
    [trades]
  );

  const filteredTrades = useMemo(() => {
    return trades.filter((trade) => {
      const matchesClient =
        clientFilter === "ALL" || trade.client_id === clientFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        trade.transaction_id.toLowerCase().includes(searchText) ||
        trade.client_id.toLowerCase().includes(searchText) ||
        trade.outcome.toLowerCase().includes(searchText);

      return matchesClient && matchesSearch;
    });
  }, [trades, clientFilter, search]);

  const outcomeData = useMemo(() => {
    const counts: Record<string, number> = {};

    filteredTrades.forEach((trade) => {
      const outcome = trade.outcome || "UNKNOWN";
      counts[outcome] = (counts[outcome] || 0) + 1;
    });

    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
    }));
  }, [filteredTrades]);

  const clientActivity = useMemo(() => {
    const counts: Record<string, number> = {};

    filteredTrades.forEach((trade) => {
      counts[trade.client_id] = (counts[trade.client_id] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([client, count]) => ({ client, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);
  }, [filteredTrades]);

  const rejectedCount = filteredTrades.filter((trade) =>
    /reject|fail|deny/i.test(trade.outcome)
  ).length;

  const executedCount = filteredTrades.filter((trade) =>
    /execut|approv|success/i.test(trade.outcome)
  ).length;

  const violationCount = filteredTrades.reduce(
    (sum, trade) => sum + (trade.violations?.length || 0),
    0
  );

  if (loading) {
    return <div style={styles.page}>Loading trading activity...</div>;
  }

  if (error) {
    return (
      <div style={styles.page}>
        <h2>Unable to load trading activity</h2>
        <p>{error}</p>
        <p>Make sure the backend is running and a simulation has completed.</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Trading Activity</h1>
          <p style={styles.subtitle}>
            Transaction audit, execution outcomes and client activity
          </p>
        </div>

        <select
          style={styles.select}
          value={clientFilter}
          onChange={(event) => setClientFilter(event.target.value)}
        >
          <option value="ALL">All Clients</option>
          {clients.map((client) => (
            <option key={client} value={client}>
              {client}
            </option>
          ))}
        </select>
      </div>

      <section style={styles.grid}>
        <SummaryCard
          label="TOTAL TRANSACTIONS"
          value={filteredTrades.length.toLocaleString()}
          note="Audit records in current filter"
        />
        <SummaryCard
          label="EXECUTED / APPROVED"
          value={executedCount.toLocaleString()}
          note="Based on recorded outcome labels"
        />
        <SummaryCard
          label="REJECTED / FAILED"
          value={rejectedCount.toLocaleString()}
          note="Based on recorded outcome labels"
        />
        <SummaryCard
          label="RECORDED VIOLATIONS"
          value={violationCount.toLocaleString()}
          note="Violation entries in audit records"
        />
      </section>

      <section style={styles.chartGrid}>
        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>Transaction Outcomes</h2>
          <p style={styles.panelSubtitle}>
            Distribution of recorded audit outcomes
          </p>

          {outcomeData.length > 0 ? (
            <div style={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={outcomeData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius="55%"
                    outerRadius="78%"
                    paddingAngle={3}
                  >
                    {outcomeData.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={getOutcomeColor(item.name) || COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p style={styles.empty}>No outcome data available.</p>
          )}
        </div>

        <div style={styles.panel}>
          <h2 style={styles.panelTitle}>Client Trading Activity</h2>
          <p style={styles.panelSubtitle}>
            Transaction count by client account (top 12)
          </p>

          {clientActivity.length > 0 ? (
            <div style={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clientActivity}
                  margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#263449"
                  />
                  <XAxis
                    dataKey="client"
                    tick={{ fill: "#94a3b8", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#94a3b8", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#111c30",
                      border: "1px solid #334155",
                      borderRadius: 8,
                      color: "#f8fafc",
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Transactions"
                    fill="#6366f1"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p style={styles.empty}>No client activity available.</p>
          )}
        </div>
      </section>

      <section style={styles.panel}>
        <div style={styles.tableHeader}>
          <div>
            <h2 style={styles.panelTitle}>Transaction Audit Log</h2>
            <p style={styles.panelSubtitle}>
              Actual records returned by the AEGIS audit endpoint
            </p>
          </div>

          <input
            style={styles.search}
            placeholder="Search transaction or client..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {filteredTrades.length > 0 ? (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Transaction ID</th>
                  <th style={styles.th}>Client</th>
                  <th style={styles.th}>Outcome</th>
                  <th style={styles.th}>Violations</th>
                  <th style={styles.th}>Portfolio Version</th>
                </tr>
              </thead>

              <tbody>
                {filteredTrades.map((trade) => (
                  <tr key={trade.transaction_id}>
                    <td style={styles.td}>
                      <strong>{trade.transaction_id}</strong>
                    </td>
                    <td style={styles.td}>{trade.client_id}</td>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.badge,
                          color: getOutcomeColor(trade.outcome),
                          background: `${getOutcomeColor(trade.outcome)}20`,
                        }}
                      >
                        {trade.outcome}
                      </span>
                    </td>
                    <td style={styles.td}>
                      {trade.violations?.length
                        ? trade.violations.join(", ")
                        : "None"}
                    </td>
                    <td style={styles.td}>
                      {trade.portfolio_version}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={styles.empty}>No transactions match your filters.</p>
        )}

        <p style={styles.cardNote}>
          Showing {filteredTrades.length.toLocaleString()} of{" "}
          {trades.length.toLocaleString()} audit records
        </p>
      </section>
    </div>
  );
}
