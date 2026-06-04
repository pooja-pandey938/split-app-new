import { api, type Group, type Expense, type Balance, type UserDashboard } from "../services/api";

export class Store {
  groups: Group[] = [];
  expenses: Expense[] = [];
  balances: Balance[] = [];
  dashboard: UserDashboard | null = null;
  loading = false;
  error: string | null = null;

  private listeners: Set<() => void> = new Set();

  subscribe(cb: () => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  async loadGroups() {
    this.loading = true;
    this.notify();
    try {
      this.groups = await api.getGroups();
      this.error = null;
    } catch (e: any) {
      this.error = e.message;
    }
    this.loading = false;
    this.notify();
  }

  async createGroup(name: string, description = "") {
    await api.createGroup({ name, description });
    await this.loadGroups();
  }

  async loadExpenses(groupId: string) {
    this.loading = true;
    this.notify();
    try {
      this.expenses = await api.getExpenses(groupId);
      this.error = null;
    } catch (e: any) {
      this.error = e.message;
    }
    this.loading = false;
    this.notify();
  }

  async createExpense(groupId: string, data: any) {
    await api.createExpense(groupId, data);
    await this.loadExpenses(groupId);
  }

  async loadBalances(groupId: string) {
    this.loading = true;
    this.notify();
    try {
      this.balances = await api.getBalances(groupId);
      this.error = null;
    } catch (e: any) {
      this.error = e.message;
    }
    this.loading = false;
    this.notify();
  }

  async createSettlement(groupId: string, data: any) {
    await api.createSettlement(groupId, data);
    await this.loadBalances(groupId);
  }

  async loadDashboard() {
    this.loading = true;
    this.notify();
    try {
      this.dashboard = await api.getDashboard();
      this.error = null;
    } catch (e: any) {
      this.error = e.message;
    }
    this.loading = false;
    this.notify();
  }
}

export const store = new Store();
