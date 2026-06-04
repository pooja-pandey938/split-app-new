import { LitElement, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { store } from "../store/store";

@customElement("balance-summary")
export class BalanceSummary extends LitElement {
  @property({ type: String })
  groupId: string | null = null;

  @state()
  private balances: { user_name: string; balance: string }[] = [];

  @state()
  private loading = true;

  @state()
  private error: string | null = null;

  private unsubscribe: (() => void) | null = null;

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = store.subscribe(() => {
      this.balances = store.balances.map((b) => ({
        user_name: (b as any).user_name || b.user_id,
        balance: b.balance,
      }));
      this.loading = store.loading;
      this.error = store.error;
    });
    if (this.groupId) this.load();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  async load() {
    if (!this.groupId) return;
    await store.loadBalances(this.groupId);
  }

  render() {
    if (this.loading) return html`<div class="text-center py-4 text-gray-500">Loading balances...</div>`;
    if (this.error) return html`<div class="text-red-500 p-4 bg-red-50 rounded-lg">${this.error}</div>`;

    return html`
      <div class="space-y-4">
        <h2 class="text-2xl font-semibold text-gray-800">Balances</h2>
        ${this.balances.length === 0
          ? html`<p class="text-gray-500">No balances to show.</p>`
          : html`
            <div class="space-y-2">
              ${this.balances.map(
                (b) => html`
                  <div class="bg-white border rounded-xl px-4 py-3 flex justify-between items-center">
                    <span class="font-medium text-gray-700">${b.user_name}</span>
                    <span class=${parseFloat(b.balance) >= 0 ? "text-green-600" : "text-red-600"}>
                      ${parseFloat(b.balance) >= 0 ? "+" : ""}$${parseFloat(b.balance).toFixed(2)}
                    </span>
                  </div>
                `
              )}
            </div>
          `}
        <button
          @click=${() => this.dispatchEvent(new CustomEvent("navigate", { bubbles: true, composed: true }))}
          class="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
        >
          Back
        </button>
      </div>
    `;
  }
}
