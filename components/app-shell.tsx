"use client";

import { useState, useRef } from "react";
import { InvestmentsPage } from "@/features/investments/investments-page";
import { InvestmentSummary } from "@/features/investments/investment-summary";
import { Dashboard } from "@/components/dashboard/dashboard";
import { WorkspaceNavigation, type PageName } from "@/components/workspace-navigation";
import { QuickRecord } from "@/components/quick-record";
import { Button } from "@/components/ui/button";
import type { PigStatus } from "@/domain/entities";
import type { SaleFilter } from "@/domain/collections";
import type { WorkspaceSnapshot } from "@/application/ports/piggy-track-repository";
import { Icon } from "@/components/ui/icon";
import { AuthScreen } from "@/features/auth/auth-screen";
import { BatchesPage } from "@/features/batches/batches-page";
import { BuyersPage } from "@/features/buyers/buyers-page";
import { ExpensesPage } from "@/features/expenses/expenses-page";
import { FeedPage } from "@/features/feed/feed-page";
import { PigsPage } from "@/features/pigs/pigs-page";
import { ReportsPage } from "@/features/reports/reports-page";
import { SettingsPage } from "@/features/settings/settings-page";
import { SalesPage } from "@/features/sales/sales-page";
import { useAuth } from "@/hooks/use-auth";
import { usePiggyTrack } from "@/hooks/use-piggy-track";

export function AppShell() {
  const auth = useAuth();
  if (auth.loading) return <LoadingScreen label="Checking your workspace…" />;
  if (auth.configured && !auth.user)
    return <AuthScreen message={auth.message} onSignIn={auth.signIn} onSignUp={auth.signUp} />;
  return <FarmSession key={auth.user?.id ?? "local"} auth={auth} />;
}

function FarmSession({ auth }: { auth: ReturnType<typeof useAuth> }) {
  const store = usePiggyTrack(true);
  if (store.loading) return <LoadingScreen label="Loading farm records…" />;
  if (!store.workspace)
    return (
      <ErrorScreen message={store.error ?? "Unable to open your farm."} onRetry={store.reload} />
    );
  return (
    <Workspace key={store.workspace.farmId} auth={auth} store={store} workspace={store.workspace} />
  );
}

interface Destination {
  page: PageName;
  pigFilter?: PigStatus | "All";
  editPigId?: string;
  buyerId?: string;
  filter?: SaleFilter;
}

function Workspace({
  auth,
  store,
  workspace,
}: {
  auth: ReturnType<typeof useAuth>;
  store: ReturnType<typeof usePiggyTrack>;
  workspace: WorkspaceSnapshot;
}) {
  const { data } = workspace;
  const [target, setTarget] = useState<Destination>({ page: "Dashboard" });
  const { page } = target;
  const [selected, setSelected] = useState("");
  const [entry, setEntry] = useState(0);
  const [quick, setQuick] = useState(false);
  const main = useRef<HTMLElement>(null);
  const batch =
    data.batches.find((b) => b.id === selected) ??
    data.batches.find((b) => b.status === "Active") ??
    data.batches[0];
  const currentBatchId = batch?.id ?? "";
  const canEdit = workspace.farmRole === "Owner";
  const displayName = auth.user?.email?.split("@")[0] ?? "Demo User";
  function navigate(page: PageName, details: Omit<Destination, "page"> = {}) {
    setQuick(false);
    if (details.editPigId) setEntry((n) => n + 1);
    setTarget({ page, ...details });
    requestAnimationFrame(() => {
      if (!document.querySelector('[role="dialog"]')) main.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  function setSelectedBatchId(id: string) {
    setSelected(id);
    setTarget({ page });
  }
  const action =
    canEdit && batch ? (
      <Button className="primary-button" disabled={store.saving} onClick={() => setQuick(true)}>
        <Icon name="plus" />
        Add record
      </Button>
    ) : !canEdit && batch && page === "Dashboard" ? (
      <Button
        className="secondary-button"
        onClick={() => navigate("Sales", { filter: "Outstanding" })}
      >
        View balances
      </Button>
    ) : null;
  return (
    <div className="app-frame">
      <WorkspaceNavigation
        workspace={workspace}
        page={page}
        displayName={displayName}
        signOut={auth.configured ? auth.signOut : undefined}
        saving={store.saving}
        switchFarm={store.switchFarm}
        navigate={navigate}
        action={action}
      />
      <main className="main-content" tabIndex={-1} id="top" ref={main}>
        <div className="content-wrap">
          {store.error && (
            <div className="error-banner" role="alert">
              {store.error}
              <Button disabled={store.saving} onClick={() => void store.reload()}>
                Refresh records
              </Button>
            </div>
          )}
          {page === "Dashboard" && (
            <>
              <header className="page-heading home-heading">
                <div>
                  <h1>Dashboard</h1>
                  <p>Welcome, {displayName}</p>
                </div>
                {action}
              </header>
              {batch && (
                <Dashboard
                  data={data}
                  selectedBatchId={currentBatchId}
                  onBatchChange={setSelectedBatchId}
                  onOpenPigs={(pigFilter) => navigate("Pigs", { pigFilter })}
                  onOpenExpenses={() => navigate("Expenses")}
                  onOpenFeed={() => navigate("Feed")}
                  onOpenSales={(filter, buyerId) => navigate("Sales", { filter, buyerId })}
                  onOpenReports={() => navigate("Reports")}
                />
              )}
            </>
          )}
          <div key={currentBatchId} className="feature-page">
            {page === "Batches" && (
              <BatchesPage
                canEdit={canEdit}
                data={data}
                saving={store.saving}
                onSave={store.saveBatch}
                onDelete={store.deleteBatch}
              />
            )}
            {page === "Pigs" && currentBatchId && (
              <PigsPage
                key={entry}
                initialFilter={target.pigFilter}
                editPigId={target.editPigId}
                canEdit={canEdit}
                data={data}
                selectedBatchId={currentBatchId}
                onBatchChange={setSelectedBatchId}
                saving={store.saving}
                onSave={store.savePig}
                onDelete={store.deletePig}
              />
            )}
            {page === "Expenses" && currentBatchId && (
              <ExpensesPage
                canEdit={canEdit}
                data={data}
                selectedBatchId={currentBatchId}
                onBatchChange={setSelectedBatchId}
                saving={store.saving}
                onSave={store.saveExpense}
                onDelete={store.deleteExpense}
                onReconcile={store.reconcilePigPurchases}
              />
            )}
            {page === "Feed" && currentBatchId && (
              <FeedPage
                canEdit={canEdit}
                data={data}
                selectedBatchId={currentBatchId}
                onBatchChange={setSelectedBatchId}
                saving={store.saving}
                onSave={store.saveExpense}
                onDelete={store.deleteExpense}
              />
            )}
            {page === "Sales" && currentBatchId && (
              <SalesPage
                initialBuyerId={target.buyerId}
                initialFilter={target.filter}
                canEdit={canEdit}
                data={data}
                selectedBatchId={currentBatchId}
                onBatchChange={setSelectedBatchId}
                saving={store.saving}
                onSaveSale={store.saveSale}
                onDeleteSale={store.deleteSale}
                onSavePayment={store.savePayment}
                onDeletePayment={store.deletePayment}
                onOpenBuyers={() => navigate("Buyers")}
              />
            )}
            {page === "Buyers" && (
              <BuyersPage
                canEdit={canEdit}
                data={data}
                saving={store.saving}
                onSave={store.saveBuyer}
                onDelete={store.deleteBuyer}
              />
            )}
            {page === "Farm Investments" && (
              <InvestmentsPage
                canEdit={canEdit}
                data={data}
                saving={store.saving}
                onSave={store.saveInvestment}
                onDelete={store.deleteInvestment}
              />
            )}

            {page === "Reports" && (
              <ReportsPage
                data={data}
                selectedBatchId={currentBatchId}
                onBatchChange={setSelectedBatchId}
              />
            )}
            {page === "Settings" && (
              <SettingsPage
                workspace={workspace}
                cloudEnabled={auth.configured}
                saving={store.saving}
                onSwitchFarm={store.switchFarm}
                onRenameFarm={store.renameFarm}
                onCreateInvitation={store.createFarmInvitation}
                onAcceptInvitation={store.acceptFarmInvitation}
                onRemoveMember={store.removeFarmMember}
              />
            )}
            {(page === "Dashboard" ||
              page === "Pigs" ||
              page === "Expenses" ||
              page === "Feed" ||
              page === "Sales") &&
              !currentBatchId && (
                <div className="inline-empty dashboard-empty">
                  <Icon name="batches" />
                  <h2>No batches yet</h2>
                  <p>Pigs, expenses, feed, and sales must belong to a batch.</p>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => navigate("Batches")}
                  >
                    Go to batches
                  </button>
                </div>
              )}
          </div>
          {page === "Reports" && <InvestmentSummary investments={data.investments} details />}
          {page === "Dashboard" && (
            <Button className="investment-link" onClick={() => navigate("Farm Investments")}>
              <Icon name="farm" />
              Farm investments · Whole farm
              <Icon name="arrow" />
            </Button>
          )}
        </div>
      </main>
      {quick && canEdit && batch && (
        <QuickRecord
          batch={batch}
          data={data}
          store={store}
          close={() => setQuick(false)}
          openBuyers={() => navigate("Buyers")}
          editPig={(editPigId) => navigate("Pigs", { editPigId, pigFilter: "Active" })}
        />
      )}
    </div>
  );
}
function LoadingScreen({ label }: { label: string }) {
  return (
    <main className="state-page" role="status">
      <div className="loading-mark">
        <Icon name="pigs" />
      </div>
      <h1>{label}</h1>
      <div className="loading-line" />
    </main>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  return (
    <main className="state-page">
      <div className="state-icon">!</div>
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <button className="primary-button" type="button" onClick={() => void onRetry()}>
        Try again
      </button>
    </main>
  );
}
