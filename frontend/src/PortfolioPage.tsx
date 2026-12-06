
import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";
import { api } from "./services/api";

type Holding = {
  symbol: string;
  quantity: string | number;
  price: string | number;
  market_value: string | number;
  weight: string | number;
};

type Portfolio = {
  client_id: string;
  cash: string | number;
  cash_weight: string | number;
  total_value: string | number;
  version?: number;
  holdings: Holding[];
};

type Client = {
  client_id: string;
  risk_profile?: string;
};

const COLORS = [
  "#6366f1",
  "#06b6d4",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#8b5cf6",
  "#f97316",
  "#64748b",
];

const numberValue = (value: string | number | undefined) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const percentage = (value: number) =>
  `${(value * 100).toFixed(2)}%`;

export default function PortfolioPage() {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [portfolioResponse, clientResponse] = await Promise.all([
          api.getPortfolios(),
          api.getClients(),
        ]);

        const portfolioData = portfolioResponse as {
          portfolios?: Portfolio[];
        };

        const clientData = clientResponse as {
          clients?: Client[];
        };

        if (cancelled) return;

        const portfolioList = Array.isArray(portfolioData.portfolios)
          ? portfolioData.portfolios
          : [];

        const clientList = Array.isArray(clientData.clients)
          ? clientData.clients
          : [];

        setPortfolios(portfolioList);
        setClients(clientList);

        if (portfolioList.length > 0) {
          setSelectedClient(portfolioList[0].client_id);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load portfolio data."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  const portfolio = useMemo(
    () =>
      portfolios.find(
        (item) => item.client_id === selectedClient
      ),
    [portfolios, selectedClient]
  );

  const holdings = portfolio?.holdings ?? [];

  const totalValue = numberValue(portfolio?.total_value);
  const cashValue = numberValue(portfolio?.cash);
  const investedValue = holdings.reduce(
    (sum, holding) => sum + numberValue(holding.market_value),
    0
  );

  const allocationData = [
    ...holdings.map((holding) => ({
      name: holding.symbol,
      value: numberValue(holding.market_value),
    })),
    ...(cashValue > 0
      ? [{ name: "Cash", value: cashValue }]
      : []),
  ].filter((item) => item.value > 0);

  const cashData = [
    { name: "Invested", value: investedValue },
    { name: "Cash", value: cashValue },
  ].filter((item) => item.value > 0);

  const selectedClientInfo = clients.find(
    (client) => client.client_id === selectedClient
  );

  if (loading) {
    return (
      <div style={styles.message}>
        Loading portfolio data...
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.message}>
        <h2>Unable to load portfolio</h2>
        <p>{error}</p>
        <p>
          Check that your backend is running and that a simulation
          has been completed.
        </p>
      </div>
    );
  }

  if (portfolios.length === 0) {
    return (
      <div style={styles.message}>
        <h2>No portfolio data available</h2>
        <p>Run a simulation first, then return to this page.</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.heading}>Portfolio</h1>
          <p style={styles.subtitle}>
            Portfolio allocation, holdings and cash position
          </p>
        </div>

        <div>
          <label style={styles.selectLabel}>
            Select Client
          </label>
          <select
            value={selectedClient}
            onChange={(event) =>
              setSelectedClient(event.target.value)
            }
            style={styles.select}
          >
            {portfolios.map((item) => (
              <option
                key={item.client_id}
                value={item.client_id}
              >
                {item.client_id}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={styles.summaryGrid}>
        <SummaryCard
          title="Total Portfolio Value"
          value={money(totalValue)}
          subtitle="Current simulated portfolio value"
        />
        <SummaryCard
          title="Invested Value"
          value={money(investedValue)}
          subtitle="Value of all holdings"
        />
        <SummaryCard
          title="Cash Balance"
          value={money(cashValue)}
          subtitle="Available portfolio cash"
        />
        <SummaryCard
          title="Number of Holdings"
          value={String(holdings.length)}
          subtitle="Assets currently held"
        />
      </div>

      <div style={styles.chartGrid}>
        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>
            Asset Allocation
          </h2>
          <p style={styles.panelSubtitle}>
            Portfolio value by holding and cash
          </p>

          {allocationData.length > 0 ? (
            <div style={styles.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={allocationData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="55%"
                    outerRadius="78%"
                    paddingAngle={3}
                  >
                    {allocationData.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => money(Number(value))}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p style={styles.empty}>No allocation data available.</p>
          )}
        </section>

        <section style={styles.panel}>
          <h2 style={styles.panelTitle}>
            Cash vs Invested
          </h2>
          <p style={styles.panelSubtitle}>
            How the portfolio value is distributed
          </p>

          {cashData.length > 0 ? (
            <>
              <div style={styles.chart}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={cashData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="58%"
                      outerRadius="80%"
                      paddingAngle={4}
                    >
                      <Cell fill="#10b981" />
                      <Cell fill="#6366f1" />
                    </Pie>
                    <Tooltip
                      formatter={(value) => money(Number(value))}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={styles.cashBreakdown}>
                <div>
                  <span style={styles.dot("#10b981")} />
                  Invested:{" "}
                  {totalValue > 0
                    ? percentage(investedValue / totalValue)
                    : "—"}
                </div>
                <div>
                  <span style={styles.dot("#6366f1")} />
                  Cash:{" "}
                  {totalValue > 0
                    ? percentage(cashValue / totalValue)
                    : "—"}
                </div>
              </div>
            </>
          ) : (
            <p style={styles.empty}>No cash or investment data available.</p>
          )}
        </section>
      </div>

      <section style={styles.panel}>
        <div style={styles.tableHeader}>
          <div>
            <h2 style={styles.panelTitle}>Holdings</h2>
            <p style={styles.panelSubtitle}>
              Individual assets in this portfolio
            </p>
          </div>
          <span style={styles.holdingCount}>
            {holdings.length} assets
          </span>
        </div>

        {holdings.length > 0 ? (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Asset</th>
                  <th style={styles.th}>Quantity</th>
                  <th style={styles.th}>Current Price</th>
                  <th style={styles.th}>Market Value</th>
                  <th style={styles.th}>Portfolio Weight</th>
                </tr>
              </thead>

              <tbody>
                {holdings.map((holding, index) => (
                  <tr key={holding.symbol}>
                    <td style={styles.td}>
                      <span
                        style={{
                          ...styles.assetDot,
                          background:
                            COLORS[index % COLORS.length],
                        }}
                      />
                      <strong>{holding.symbol}</strong>
                    </td>
                    <td style={styles.td}>
                      {numberValue(holding.quantity).toLocaleString()}
                    </td>
                    <td style={styles.td}>
                      {money(numberValue(holding.price))}
                    </td>
                    <td style={styles.td}>
                      {money(numberValue(holding.market_value))}
                    </td>
                    <td style={styles.td}>
                      {percentage(numberValue(holding.weight))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={styles.empty}>
            This client currently has no holdings.
          </p>
        )}
      </section>

      <section style={styles.clientInfo}>
        <div>
          <span style={styles.infoLabel}>Selected Client</span>
          <strong>{selectedClient}</strong>
        </div>
        <div>
          <span style={styles.infoLabel}>Risk Profile</span>
          <strong>
            {selectedClientInfo?.risk_profile ?? "Not available"}
          </strong>
        </div>
        <div>
          <span style={styles.infoLabel}>Portfolio Version</span>
          <strong>{portfolio?.version ?? "—"}</strong>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div style={styles.summaryCard}>
      <p style={styles.cardTitle}>{title}</p>
      <h2 style={styles.cardValue}>{value}</h2>
      <p style={styles.cardSubtitle}>{subtitle}</p>
    </div>
  );
}

const styles: Record<string, any> = {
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
    gap: "20px",
    flexWrap: "wrap",
    marginBottom: "28px",
  },
  heading: {
    fontSize: "28px",
    fontWeight: 700,
    margin: 0,
    color: "#f8fafc",
  },
  subtitle: {
    color: "#94a3b8",
    marginTop: "7px",
    fontSize: "14px",
  },
  selectLabel: {
    display: "block",
    color: "#94a3b8",
    fontSize: "12px",
    marginBottom: "7px",
  },
  select: {
    minWidth: "190px",
    padding: "11px 14px",
    borderRadius: "9px",
    border: "1px solid #334155",
    background: "#111c30",
    color: "#f8fafc",
    outline: "none",
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
    gap: "16px",
    marginBottom: "22px",
  },
  summaryCard: {
    background: "#111c30",
    border: "1px solid #263449",
    borderRadius: "13px",
    padding: "20px",
  },
  cardTitle: {
    color: "#94a3b8",
    fontSize: "13px",
    margin: 0,
  },
  cardValue: {
    color: "#f8fafc",
    fontSize: "25px",
    margin: "13px 0 7px",
  },
  cardSubtitle: {
    color: "#64748b",
    fontSize: "12px",
    margin: 0,
  },
  chartGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: "18px",
    marginBottom: "22px",
  },
  panel: {
    background: "#111c30",
    border: "1px solid #263449",
    borderRadius: "13px",
    padding: "21px",
    marginBottom: "20px",
    minWidth: 0,
  },
  panelTitle: {
    fontSize: "17px",
    color: "#f8fafc",
    margin: 0,
  },
  panelSubtitle: {
    color: "#94a3b8",
    fontSize: "12px",
    marginTop: "7px",
  },
  chart: {
    width: "100%",
    height: "280px",
    marginTop: "12px",
  },
  cashBreakdown: {
    display: "flex",
    justifyContent: "center",
    gap: "22px",
    flexWrap: "wrap",
    color: "#cbd5e1",
    fontSize: "12px",
  },
  dot: (color: string) => ({
    display: "inline-block",
    width: "9px",
    height: "9px",
    borderRadius: "50%",
    background: color,
    marginRight: "7px",
  }),
  tableHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    flexWrap: "wrap",
  },
  holdingCount: {
    background: "#1e293b",
    color: "#cbd5e1",
    padding: "7px 11px",
    borderRadius: "20px",
    fontSize: "12px",
  },
  tableWrapper: {
    width: "100%",
    overflowX: "auto",
    marginTop: "18px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left" as const,
    whiteSpace: "nowrap" as const,
  },
  th: {
    color: "#94a3b8",
    fontSize: "12px",
    fontWeight: 500,
    padding: "13px 14px",
    borderBottom: "1px solid #334155",
  },
  td: {
    color: "#e2e8f0",
    fontSize: "13px",
    padding: "15px 14px",
    borderBottom: "1px solid #1e293b",
  },
  assetDot: {
    display: "inline-block",
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    marginRight: "10px",
  },
  clientInfo: {
    display: "flex",
    flexWrap: "wrap",
    gap: "35px",
    background: "#111c30",
    border: "1px solid #263449",
    borderRadius: "13px",
    padding: "18px 22px",
  },
  infoLabel: {
    display: "block",
    color: "#64748b",
    fontSize: "11px",
    marginBottom: "7px",
  },
  empty: {
    color: "#94a3b8",
    textAlign: "center" as const,
    padding: "35px 10px",
  },
  message: {
    padding: "50px 25px",
    color: "#e2e8f0",
    background: "#0b1120",
    minHeight: "300px",
  },
};
