import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { BuddyDetails } from "./buddy-details.jsx";
import { BuddyStats } from "./buddy-stats.jsx";

function BuddyShellContents({ hasPet, slide, onBuddy, onPet, icon, iconTextParts }) {
  return (
    <div className="sheet" role="dialog" aria-label="Buddy details">
      <div className="grab" />
      <div className="bslides" id="bslides" hidden={!hasPet}>
        <button type="button" className={"bsl" + (slide === "b" ? " on" : "")} id="bsl-b" onClick={onBuddy}>
          <IconText text="👤 Buddy Info" icon={icon} iconTextParts={iconTextParts} />
        </button>
        <button type="button" className={"bsl" + (slide === "p" ? " on" : "")} id="bsl-p" onClick={onPet}>
          <IconText text="🐾 Pet Info" icon={icon} iconTextParts={iconTextParts} />
        </button>
      </div>
      <div id="bbody"><BuddyDetails /></div>
      <button className="done" id="bdone" type="button" onClick={() => setBuddyModalOpen(false)}>Done</button>
    </div>
  );
}

function StatsShellContents({ icon, iconTextParts }) {
  return (
    <div className="sheet" role="dialog" aria-label="Buddy stats">
      <div className="grab" />
      <h3 className="vt"><IconText text="📊 Buddy stats" icon={icon} iconTextParts={iconTextParts} /></h3>
      <div id="buddy-stats"><BuddyStats /></div>
      <button className="done" id="sdone" type="button" onClick={() => setBuddyStatsOpen(false)}>Done</button>
    </div>
  );
}

export const BuddyShell = memo(function BuddyShell() {
  const shell = useStore(appStore, (state) => state.world.buddyShell);
  const open = useStore(appStore, (state) => state.world.buddyOpen);
  return <div className={"modal" + (open ? " show" : "")} id="bm"
    onClick={(event) => { if (event.target === event.currentTarget) setBuddyModalOpen(false); }}>
    {shell && <BuddyShellContents {...shell} />}
  </div>;
});

export const StatsShell = memo(function StatsShell() {
  const shell = useStore(appStore, (state) => state.world.buddyStatsShell);
  const open = useStore(appStore, (state) => state.world.buddyStatsOpen);
  return <div className={"modal" + (open ? " show" : "")} id="sm"
    onClick={(event) => { if (event.target === event.currentTarget) setBuddyStatsOpen(false); }}>
    {shell && <StatsShellContents {...shell} />}
  </div>;
});

export function renderBuddyShell(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyShell: props } })));
}

export function renderBuddyStatsShell(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyStatsShell: props } })));
}

export function setBuddyModalOpen(open) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyOpen: open } })));
}

export function setBuddyStatsOpen(open) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyStatsOpen: open } })));
}

export function isBuddyStatsOpen() {
  return appStore.getState().world.buddyStatsOpen;
}
