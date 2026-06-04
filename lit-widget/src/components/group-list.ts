import { LitElement, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { store } from "../store/store";

@customElement("group-list")
export class GroupList extends LitElement {
  @state()
  private loading = true;

  @state()
  private error: string | null = null;

  @state()
  private groups: { sys_id: string; name: string; description: string }[] = [];

  @state()
  private showCreateForm = false;

  @state()
  private newName = "";

  @state()
  private newDescription = "";

  private unsubscribe: (() => void) | null = null;

  createRenderRoot() {
    return this;
  }

  connectedCallback() {
    super.connectedCallback();
    this.unsubscribe = store.subscribe(() => {
      this.groups = store.groups;
      this.loading = store.loading;
      this.error = store.error;
    });
    this.load();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.unsubscribe?.();
  }

  async load() {
    await store.loadGroups();
  }

  async createGroup() {
    if (!this.newName.trim()) return;
    await store.createGroup(this.newName.trim(), this.newDescription.trim());
    this.newName = "";
    this.newDescription = "";
    this.showCreateForm = false;
  }

  selectGroup(id: string) {
    this.dispatchEvent(
      new CustomEvent("navigate", {
        detail: { view: "group-detail", groupId: id },
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    return html`
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-2xl font-semibold text-gray-800">Groups</h2>
          <button
            @click=${() => (this.showCreateForm = !this.showCreateForm)}
            class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            + New Group
          </button>
        </div>

        ${this.showCreateForm
          ? html`
            <div class="bg-white border rounded-xl p-4 space-y-3">
              <input
                .value=${this.newName}
                @input=${(e: InputEvent) => (this.newName = (e.target as HTMLInputElement).value)}
                placeholder="Group name"
                class="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <input
                .value=${this.newDescription}
                @input=${(e: InputEvent) => (this.newDescription = (e.target as HTMLInputElement).value)}
                placeholder="Description (optional)"
                class="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <div class="flex gap-2">
                <button @click=${this.createGroup} class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Create</button>
                <button @click=${() => (this.showCreateForm = false)} class="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">Cancel</button>
              </div>
            </div>
          `
          : ""}

        ${this.loading ? html`<p class="text-gray-500">Loading...</p>` : ""}
        ${this.error ? html`<p class="text-red-500">${this.error}</p>` : ""}

        ${!this.loading && this.groups.length === 0
          ? html`<p class="text-gray-500 py-8 text-center">No groups yet. Create one!</p>`
          : html`
            <div class="space-y-2">
              ${this.groups.map(
                (g) => html`
                  <div
                    class="bg-white border rounded-xl px-4 py-3 cursor-pointer hover:shadow-sm"
                    @click=${() => this.selectGroup(g.sys_id)}
                  >
                    <div class="font-medium text-gray-800">${g.name}</div>
                    ${g.description ? html`<div class="text-sm text-gray-500">${g.description}</div>` : ""}
                  </div>
                `
              )}
            </div>
          `}
      </div>
    `;
  }
}
