import { LitElement, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { store } from "../store/store";

@customElement("expense-list")
export class ExpenseList extends LitElement {
  @property({ type: String })
  groupId: string | null = null;

  @state()
  private expenses: { sys_id: string; description: string; amount: string; date: string; category: string }[] = [];

  @state()
  private loading = true;

  private unsubscribe: (() => void) | null = null;

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = store.subscribe(() => {
      this.expenses = store.expenses;
      this.loading = store.loading;
    });
    if (this.groupId) this.load();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  async load() {
    if (!this.groupId) return;
    await store.loadExpenses(this.groupId);
  }

  render() {
    if (this.loading) return html`<div class="text-center py-4 text-gray-500">Loading expenses...</div>`;

    return html`
      <div class="space-y-2">
        ${this.expenses.length === 0
          ? html`<p class="text-gray-500 text-sm">No expenses yet.</p>`
          : this.expenses.map(
              (e) => html`
                <div class="bg-white border rounded-lg px-4 py-3 flex justify-between items-center">
                  <div>
                    <div class="font-medium text-gray-800 text-sm">${e.description}</div>
                    <div class="text-xs text-gray-500">${e.date} · ${e.category}</div>
                  </div>
                  <span class="font-semibold text-gray-700">$${parseFloat(e.amount).toFixed(2)}</span>
                </div>
              `
            )}
      </div>
    `;
  }
}
