import { LitElement, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { store } from "../store/store";

@customElement("add-expense-form")
export class AddExpenseForm extends LitElement {
  @property({ type: String })
  groupId: string | null = null;

  @state()
  private description = "";

  @state()
  private amount = "";

  @state()
  private splitType = "equal";

  @state()
  private submitting = false;

  createRenderRoot() {
    return this;
  }

  async submit() {
    if (!this.description.trim() || !this.amount || !this.groupId) return;
    this.submitting = true;
    try {
      await store.createExpense(this.groupId, {
        description: this.description.trim(),
        amount: parseFloat(this.amount),
        date: new Date().toISOString().split("T")[0],
        category: "Other",
        split_type: this.splitType,
      });
      this.dispatchEvent(
        new CustomEvent("navigate", { bubbles: true, composed: true })
      );
    } catch (e: any) {
      alert("Error: " + e.message);
    }
    this.submitting = false;
  }

  render() {
    const handleAmountInput = (e: InputEvent) => {
      const raw = (e.target as HTMLInputElement).value;
      const cleaned = raw.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
      this.amount = cleaned;
    };

    return html`
      <div class="space-y-4">
        <h2 class="text-2xl font-semibold text-gray-800">Add Expense</h2>
        <div class="bg-white border rounded-xl p-4 space-y-3">
          <input
            .value=${this.description}
            @input=${(e: InputEvent) => (this.description = (e.target as HTMLInputElement).value)}
            placeholder="Description"
            class="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <input
            type="text"
            inputmode="decimal"
            .value=${this.amount}
            @input=${handleAmountInput}
            placeholder="Amount"
            class="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <select
            .value=${this.splitType}
            @change=${(e: Event) => (this.splitType = (e.target as HTMLSelectElement).value)}
            class="w-full border rounded-lg px-3 py-2 text-sm"
          >
            <option value="equal">Equal Split</option>
          </select>
          <div class="flex gap-2">
            <button
              @click=${this.submit}
              ?disabled=${this.submitting}
              class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              ${this.submitting ? "Saving..." : "Save"}
            </button>
            <button
              @click=${() => this.dispatchEvent(new CustomEvent("navigate", { bubbles: true, composed: true }))}
              class="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;
  }
}
