const API_BASE = "/api/now/x_split";

function getCsrfToken(): string | null {
  const gck = (window as any).g_ck;
  if (gck) return gck;
  const match = document.cookie.match(/(?:^|;\s*)x_user_token=([^;]+)/);
  return match ? match[1] : null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const token = getCsrfToken();
  if (token) headers["X-UserToken"] = token;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string>) },
    credentials: "include",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API ${res.status}: ${body}`);
  }

  const json = await res.json();
  return json.result as T;
}

export interface Group {
  sys_id: string;
  name: string;
  description: string;
}

export interface Expense {
  sys_id: string;
  description: string;
  amount: string;
  date: string;
  category: string;
  split_type: string;
  payer: string;
}

export interface Balance {
  user_id: string;
  user_name: string;
  balance: string;
}

export interface UserDashboard {
  user_id: string;
  groups: Group[];
  totals: {
    you_are_owed: string;
    you_owe: string;
  };
}

export const api = {
  getGroups: () => request<Group[]>(`/groups`),
  createGroup: (data: { name: string; description?: string }) =>
    request<Group>(`/groups`, { method: "POST", body: JSON.stringify(data) }),
  getExpenses: (groupId: string) => request<Expense[]>(`/groups/${groupId}/expenses`),
  createExpense: (groupId: string, data: any) =>
    request<Expense>(`/groups/${groupId}/expenses`, { method: "POST", body: JSON.stringify(data) }),
  getBalances: (groupId: string) => request<Balance[]>(`/groups/${groupId}/balances`),
  createSettlement: (groupId: string, data: any) =>
    request<any>(`/groups/${groupId}/settlements`, { method: "POST", body: JSON.stringify(data) }),
  getDashboard: () => request<UserDashboard>(`/user/dashboard`),
};
