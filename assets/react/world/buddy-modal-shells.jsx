import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { BuddyDetails } from "./buddy-details.jsx";
import { BuddyStats } from "./buddy-stats.jsx";

function BuddyShellContents({ hasPet, slide, onBuddy, onPet, onDone, icon, iconTextParts }) {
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
      <button className="done" id="bdone" type="button" onClick={onDone}>Done</button>
    </div>
  );
}

function StatsShellContents({ onDone, icon, iconTextParts }) {
  return (
    <div className="sheet" role="dialog" aria-label="Buddy stats">
      <div className="grab" />
      <h3 className="vt"><IconText text="📊 Buddy stats" icon={icon} iconTextParts={iconTextParts} /></h3>
      <div id="buddy-stats"><BuddyStats /></div>
      <button className="done" id="sdone" type="button" onClick={onDone}>Done</button>
    </div>
  );
}

export const BuddyShell = memo(function BuddyShell() {
  const shell = useStore(appStore, (state) => state.world.buddyShell);
  return <div className="modal" id="bm">{shell && <BuddyShellContents {...shell} />}</div>;
});

export const StatsShell = memo(function StatsShell() {
  const shell = useStore(appStore, (state) => state.world.buddyStatsShell);
  return <div className="modal" id="sm">{shell && <StatsShellContents {...shell} />}</div>;
});

export function renderBuddyShell(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyShell: props } })));
}

export function renderBuddyStatsShell(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, buddyStatsShell: props } })));
}
