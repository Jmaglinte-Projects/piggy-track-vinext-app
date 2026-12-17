import { paymentBalance, validatePaymentAmount } from "@/domain/collections";
import { validateInvestment } from "@/domain/investments";
import { WorkspaceAccessError } from "@/application/ports/piggy-track-repository";
import type { FarmPreferenceStore } from "@/application/ports/farm-preference-store";
import type {
  BatchInput,
  BuyerInput,
  ExpenseInput,
  InvestmentInput,
  FarmInvitation,
  PaymentInput,
  PigInput,
  PiggyTrackRepository,
  SaleInput,
  WorkspaceSnapshot,
} from "@/application/ports/piggy-track-repository";

export class PaymentReviewError extends Error {
  constructor(
    message: string,
    readonly snapshot: WorkspaceSnapshot,
  ) {
    super(message);
  }
}

/**
 * Application boundary for PiggyTrack workflows.
 *
 * Presentation code talks to this class rather than coordinating repository
 * calls or browser persistence itself. Infrastructure is injected through
 * ports, keeping every workflow testable without React, Supabase, or a DOM.
 */
export class PiggyTrackApplication {
  private workspace: WorkspaceSnapshot | null = null;
  constructor(
    private readonly repository: PiggyTrackRepository,
    private readonly farmPreferenceStore: FarmPreferenceStore,
  ) {}

  async loadWorkspace(): Promise<WorkspaceSnapshot> {
    let workspace: WorkspaceSnapshot;
    try {
      workspace = await this.repository.loadWorkspace(
        this.farmPreferenceStore.getPreferredFarmId(),
      );
    } catch (cause) {
      if (!(cause instanceof WorkspaceAccessError)) throw cause;
      workspace = await this.repository.loadWorkspace();
    }
    this.farmPreferenceStore.setPreferredFarmId(workspace.farmId);
    this.workspace = workspace;
    return workspace;
  }

  async reloadWorkspace(): Promise<WorkspaceSnapshot> {
    const workspace = await this.repository.loadWorkspace();
    this.workspace = workspace;
    return workspace;
  }

  async switchFarm(farmId: string): Promise<WorkspaceSnapshot> {
    const workspace = await this.repository.loadWorkspace(farmId);
    this.farmPreferenceStore.setPreferredFarmId(workspace.farmId);
    this.workspace = workspace;
    return workspace;
  }

  async acceptFarmInvitation(code: string): Promise<WorkspaceSnapshot> {
    const farmId = await this.repository.acceptFarmInvitation(code);
    const workspace = await this.repository.loadWorkspace(farmId);
    this.farmPreferenceStore.setPreferredFarmId(workspace.farmId);
    this.workspace = workspace;
    return workspace;
  }

  createFarmInvitation(): Promise<FarmInvitation> {
    this.requireOwner();
    return this.repository.createFarmInvitation();
  }

  renameFarm(name: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.renameFarm(name));
  }

  removeFarmMember(userId: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.removeFarmMember(userId));
  }

  saveBatch(input: BatchInput, id?: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.saveBatch(input, id));
  }

  deleteBatch(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deleteBatch(id));
  }

  reconcilePigPurchases(batchId: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.reconcilePigPurchases(batchId));
  }

  savePig(input: PigInput, id?: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.savePig(input, id));
  }

  deletePig(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deletePig(id));
  }

  async saveExpense(input: ExpenseInput, id?: string): Promise<WorkspaceSnapshot> {
    const current = this.requireOwner();
    const expense = await this.repository.saveExpense(input, id);
    return this.refreshConfirmedRecord(current, {
      expenses: [expense, ...current.data.expenses.filter((e) => e.id !== expense.id)],
    });
  }

  deleteExpense(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deleteExpense(id));
  }

  saveInvestment(input: InvestmentInput, id?: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => {
      validateInvestment(input);
      return this.repository.saveInvestment(input, id);
    });
  }

  deleteInvestment(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deleteInvestment(id));
  }

  saveBuyer(input: BuyerInput, id?: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.saveBuyer(input, id));
  }

  deleteBuyer(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deleteBuyer(id));
  }

  saveSale(input: SaleInput, id?: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.saveSale(input, id));
  }

  deleteSale(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deleteSale(id));
  }

  private recordingPayment = false;

  async savePayment(input: PaymentInput, id?: string): Promise<WorkspaceSnapshot> {
    const previous = this.requireOwner();
    if (this.recordingPayment) throw new Error("A payment is already being saved.");
    this.recordingPayment = true;
    try {
      const latest = await this.repository.loadWorkspace(previous.farmId);
      if (latest.farmId !== previous.farmId) throw new WorkspaceAccessError();
      this.workspace = latest;
      if (latest.farmRole !== "Owner")
        throw new PaymentReviewError("This workspace is read-only.", latest);
      const before = previous.data.sales.find((s) => s.id === input.saleId);
      const sale = latest.data.sales.find((s) => s.id === input.saleId);
      if (
        !sale ||
        !before ||
        sale.pigId !== before.pigId ||
        sale.buyerId !== before.buyerId ||
        sale.batchId !== before.batchId ||
        paymentBalance(sale, latest.data.payments, id) !==
          paymentBalance(before, previous.data.payments, id)
      )
        throw new PaymentReviewError(
          "Sale or balance changed. Review the latest details before saving.",
          latest,
        );
      validatePaymentAmount(input.amount, paymentBalance(sale, latest.data.payments, id));
      const payment = await this.repository.savePayment(input, id);
      return await this.refreshConfirmedRecord(latest, {
        payments: [payment, ...latest.data.payments.filter((p) => p.id !== payment.id)],
      });
    } finally {
      this.recordingPayment = false;
    }
  }

  deletePayment(id: string): Promise<WorkspaceSnapshot> {
    return this.executeAndReload(() => this.repository.deletePayment(id));
  }

  // An insert that already succeeded must not be submitted again after a failed refresh.
  private async refreshConfirmedRecord(
    current: WorkspaceSnapshot,
    change: Partial<WorkspaceSnapshot["data"]>,
  ): Promise<WorkspaceSnapshot> {
    try {
      return await this.reloadWorkspace();
    } catch (cause) {
      if (cause instanceof WorkspaceAccessError) throw cause;
      this.workspace = { ...current, data: { ...current.data, ...change } };
      return this.workspace;
    }
  }

  private requireOwner(): WorkspaceSnapshot {
    if (this.workspace?.farmRole !== "Owner")
      throw new Error("This workspace is read-only. Only farm owners can modify data.");
    return this.workspace;
  }

  private async executeAndReload(operation: () => Promise<unknown>): Promise<WorkspaceSnapshot> {
    this.requireOwner();
    await operation();
    return this.reloadWorkspace();
  }
}
