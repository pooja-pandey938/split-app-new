import { LitElement, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { store } from "../store/store";
import "./expense-list";
import "./add-expense-form";
import "./balance-summary";

@customElement("group-detail")
export class GroupDetail extends LitElement {
  @property({ type: String })
  groupId: string | null = null;

  @state()
  private groupName = "";

  private unsubscribe: (() => void) | null = null;

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = store.subscribe(() => {
      const found = store.groups.find((g) => g.sys_id === this.groupId);
      this.groupName = found?.name ?? "";
    });
    if (this.groupId && store.groups.length === 0) {
      store.loadGroups();
    } else {
      const found = store.groups.find((g) => g.sys_id === this.groupId);
      this.groupName = found?.name ?? "";
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  render() {
    return html`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <button
              @click=${() => this.dispatchEvent(new CustomEvent("navigate", { detail: { view: "groups" }, bubbles: true, composed: true }))}
              class="text-sm text-indigo-600 hover:underline mb-1 block"
            >
              &larr; Back to Groups
            </button>
            <h2 class="text-2xl font-semibold text-gray-800">${this.groupName || "Group"}</h2>
          </div>
        </div>
        <div class="flex gap-2">
          <button
            @click=${() => this.dispatchEvent(new CustomEvent("navigate", { detail: { view: "add-expense", groupId: this.groupId }, bubbles: true, composed: true }))}
            class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700"
          >
            Add Expense
          </button>
          <button
            @click=${() => this.dispatchEvent(new CustomEvent("navigate", { detail: { view: "balances", groupId: this.groupId }, bubbles: true, composed: true }))}
            class="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
          >
            View Balances
          </button>
        </div>
        <expense-list .groupId=${this.groupId}></expense-list>
      </div>
    `;
  }
}
