import { LitElement, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { store } from "../store/store";

@customElement("user-dashboard")
export class UserDashboard extends LitElement {
  @state()
  private loading = true;

  @state()
  private error: string | null = null;

  @state()
  private youAreOwed = "0.00";

  @state()
  private youOwe = "0.00";

  @state()
  private groups: { sys_id: string; name: string }[] = [];

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.load();
  }

  async load() {
    this.loading = true;
    try {
      await store.loadDashboard();
      if (store.dashboard) {
        this.youAreOwed = store.dashboard.totals.you_are_owed;
        this.youOwe = store.dashboard.totals.you_owe;
        this.groups = store.dashboard.groups;
      }
    } catch (e: any) {
      this.error = e.message;
    }
    this.loading = false;
  }

  render() {
    if (this.loading) return html`<div class="text-center py-8 text-gray-500">Loading dashboard...</div>`;
    if (this.error) return html`<div class="text-red-500 p-4 bg-red-50 rounded-lg">${this.error}</div>`;

    return html`
      <div class="space-y-6">
        <h2 class="text-2xl font-semibold text-gray-800">Dashboard</h2>
        <div class="grid grid-cols-2 gap-4">
          <div class="bg-green-50 border border-green-200 rounded-xl p-4">
            <div class="text-sm text-green-600 font-medium">You are owed</div>
            <div class="text-2xl font-bold text-green-700">$${this.youAreOwed}</div>
          </div>
          <div class="bg-red-50 border border-red-200 rounded-xl p-4">
            <div class="text-sm text-red-600 font-medium">You owe</div>
            <div class="text-2xl font-bold text-red-700">$${this.youOwe}</div>
          </div>
        </div>
        <div>
          <h3 class="text-lg font-medium text-gray-700 mb-2">Your Groups</h3>
          ${this.groups.length === 0
            ? html`<p class="text-gray-500">No groups yet.</p>`
            : html`
              <ul class="space-y-2">
                ${this.groups.map(
                  (g) => html`
                    <li
                      @click=${() => this.dispatchEvent(new CustomEvent("navigate", { detail: { view: "groups" }, bubbles: true, composed: true }))}
                      class="bg-white border rounded-lg px-4 py-3 cursor-pointer hover:shadow-sm"
                    >
                      ${g.name}
                    </li>
                  `
                )}
              </ul>
            `}
        </div>
      </div>
    `;
  }
}
