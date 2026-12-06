
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "";

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
};

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
    },
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.detail || `API request failed (${response.status})`;

    throw new Error(message);
  }

  return data as T;
}

export const api = {
  health: () =>
    request<Record<string, unknown>>("/api/health"),

  runSimulation: (config: {
    clients: number;
    trading_days: number;
    initial_cash: number;
    scenario: string;
  }) =>
    request<Record<string, unknown>>("/api/simulations/run", {
      method: "POST",
      body: config,
    }),

  getClients: () =>
    request<Record<string, unknown>>("/api/clients"),

  getClient: (clientId: string) =>
    request<Record<string, unknown>>(
      `/api/clients/${encodeURIComponent(clientId)}`,
    ),

  getPortfolios: () =>
    request<Record<string, unknown>>("/api/portfolios"),

  getPortfolio: (clientId: string) =>
    request<Record<string, unknown>>(
      `/api/portfolios/${encodeURIComponent(clientId)}`,
    ),

  getTrades: () =>
    request<Record<string, unknown>>("/api/trades"),

  getCompliance: () =>
    request<Record<string, unknown>>("/api/compliance"),

  getAnalytics: () =>
    request<Record<string, unknown>>("/api/analytics"),
};

export default api;
