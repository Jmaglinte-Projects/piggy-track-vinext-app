import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { AppSelect } from "@/components/ui/select";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Modal } from "@/features/shared/modal";
import type { WorkspaceSnapshot } from "@/application/ports/piggy-track-repository";

const destinations = {
  Dashboard: "dashboard",
  Batches: "batches",
  Pigs: "pigs",
  Feed: "feed",
  Expenses: "receipt",
  Sales: "sales",
  Buyers: "buyers",
  "Farm Investments": "farm",
  Reports: "reports",
  Settings: "settings",
} satisfies Record<string, IconName>;
export type PageName = keyof typeof destinations;
const mobile: PageName[] = ["Dashboard", "Pigs", "Expenses", "Sales"];

export function WorkspaceNavigation({
  workspace,
  page,
  displayName,
  signOut,
  saving,
  switchFarm,
  navigate,
  action,
}: {
  workspace: WorkspaceSnapshot;
  page: PageName;
  displayName: string;
  signOut?: () => Promise<void>;
  saving: boolean;
  switchFarm: (id: string) => Promise<void>;
  navigate: (page: PageName) => void;
  action: React.ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  function go(target: PageName) {
    setMenu(false);
    navigate(target);
  }
  const brand = (
    <Button
      className="brand brand-button"
      onClick={() => go("Dashboard")}
      aria-label="PiggyTrack home"
    >
      <span className="brand-mark">
        <Icon name="pigs" />
      </span>
      <span>
        <strong>PiggyTrack</strong>
        <small className="mobile-farm">{workspace.farmName}</small>
      </span>
    </Button>
  );
  const role =
    workspace.farmRole === "Owner" ? (
      <span className="role-label">Owner</span>
    ) : (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            className="role-label"
            aria-description="Only owners can change this farm’s records."
          >
            <Icon name="viewer" />
            Viewer · Read only
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-60 p-3 text-sm">
          Only owners can change this farm’s records.
        </PopoverContent>
      </Popover>
    );
  function link(item: PageName, compact = false) {
    const label = compact
      ? item === "Dashboard"
        ? "Home"
        : item
      : item === "Sales"
        ? "Sales & payments"
        : item === "Farm Investments"
          ? "Farm investments"
          : item;
    return (
      <Button
        key={item}
        className={`${compact ? "" : "nav-item"} ${page === item ? "active" : ""}`}
        aria-current={page === item ? "page" : undefined}
        onClick={() => go(item)}
      >
        <Icon name={destinations[item]} />
        {label}
      </Button>
    );
  }
  const contents = (
    <>
      {brand}
      <div className="farm-picker">
        <AppSelect
          ariaLabel="Farm workspace"
          value={workspace.farmId}
          disabled={saving}
          options={workspace.farms.map((farm) => ({ value: farm.id, label: farm.name }))}
          onValueChange={(id) => {
            if (id !== workspace.farmId) void switchFarm(id).catch(() => {});
          }}
        />
        {role}
      </div>
      <nav aria-label="Main navigation">
        {link("Dashboard")}
        <p className="nav-kicker">Farm</p>
        {link("Batches")}
        {link("Pigs")}
        {link("Feed")}
        <p className="nav-kicker">Money</p>
        {link("Expenses")}
        {link("Sales")}
        {link("Buyers")}
        {link("Farm Investments")}
        <hr />
        {link("Reports")}
        {link("Settings")}
      </nav>
      <div className="profile-card">
        <span className="avatar">{displayName.slice(0, 2).toUpperCase()}</span>
        <span>
          <strong>{displayName}</strong>
          <small>{signOut ? "Family member" : "Local demo mode"}</small>
        </span>
        {signOut && (
          <Button className="signout-button" onClick={() => void signOut()}>
            Sign out
          </Button>
        )}
      </div>
    </>
  );
  return (
    <>
      <aside aria-label="Farm workspace" className="sidebar">
        {contents}
      </aside>
      <header className="mobile-header">
        {brand}
        {action}
      </header>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {mobile.map((item) => link(item, true))}
        <Button
          className={mobile.includes(page) ? "" : "active"}
          aria-haspopup="dialog"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Icon name="menu" />
          More
        </Button>
      </nav>
      {menu && (
        <Modal title="Farm navigation" variant="menu" onClose={() => setMenu(false)}>
          {contents}
        </Modal>
      )}
    </>
  );
}
