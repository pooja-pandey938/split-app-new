import { LitElement, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import "./components/group-list";
import "./components/add-expense-form";
import "./components/balance-summary";
import "./components/user-dashboard";
import "./components/group-detail";

type View = "dashboard" | "groups" | "group-detail" | "add-expense" | "balances";

@customElement("split-app")
export class SplitApp extends LitElement {
  @state()
  private view: View = "dashboard";

  @state()
  private currentGroupId: string | null = null;

  createRenderRoot() {
    return this;
  }

  private navigate(view: View, groupId?: string) {
    this.view = view;
    this.currentGroupId = groupId ?? null;
  }

  render() {
    return html`
      <div class="min-h-screen bg-gray-50">
        <nav class="bg-white shadow-sm border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <h1 class="text-xl font-bold text-indigo-600">SplitApp</h1>
          <div class="flex gap-2">
            <button @click=${() => this.navigate("dashboard")} class="px-3 py-1 text-sm rounded-md bg-gray-100 hover:bg-gray-200">Dashboard</button>
            <button @click=${() => this.navigate("groups")} class="px-3 py-1 text-sm rounded-md bg-gray-100 hover:bg-gray-200">Groups</button>
          </div>
        </nav>
        <main class="max-w-3xl mx-auto p-4">
          ${this.renderView()}
        </main>
      </div>
    `;
  }

  private renderView() {
    switch (this.view) {
      case "dashboard":
        return html`<user-dashboard @navigate=${(e: CustomEvent) => this.navigate(e.detail.view, e.detail.groupId)}></user-dashboard>`;
      case "groups":
        return html`<group-list @navigate=${(e: CustomEvent) => this.navigate(e.detail.view, e.detail.groupId)}></group-list>`;
      case "add-expense":
        return html`<add-expense-form .groupId=${this.currentGroupId} @navigate=${() => this.navigate("groups")}></add-expense-form>`;
      case "balances":
        return html`<balance-summary .groupId=${this.currentGroupId} @navigate=${() => this.navigate("groups")}></balance-summary>`;
      case "group-detail":
        return html`<group-detail .groupId=${this.currentGroupId} @navigate=${(e: CustomEvent) => this.navigate(e.detail.view, e.detail.groupId)}></group-detail>`;
      default:
        return html`<user-dashboard @navigate=${(e: CustomEvent) => this.navigate(e.detail.view, e.detail.groupId)}></user-dashboard>`;
    }
  }
}
