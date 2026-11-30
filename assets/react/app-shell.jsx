import { createPortal, flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "./app-store.js";
import { DashboardShell } from "./habits/dashboard-shell.jsx";
import { BottomNav } from "./navigation/bottom-nav.jsx";
import { IconText } from "./shared/icon-text.jsx";
import { createRoot, markReactRoot } from "./shared/react-root.js";

const root = createRoot(document.getElementById("app-shell"));
const navTarget = markReactRoot(document.getElementById("nav"));
const addTarget = markReactRoot(document.getElementById("add-habit-control"));

function AppShell({ onNavigate, icon, iconTextParts }) {
  const currentPage = useStore(appStore, (state) => state.currentPage);
  return (
    <>
      <main id="pg-h" hidden={currentPage !== "h"}>
        <DashboardShell addTarget={addTarget} />
      </main>
      <main id="pg-t" hidden={currentPage !== "t"}>
        <div id="world-status" />
        <div className="scene" id="scene">
          <svg id="tsvg" viewBox="0 0 360 300" aria-hidden="true" />
          <div id="walkers" data-legacy-dom="" />
        </div>
        <div className="tstats" id="town-stats" />
        <div id="world-actions" />
        <div id="daily-verse" />
        <div id="town-completion" />
        <div className="gcard" id="gcard" hidden>
          <div>
            <b>{icon && <IconText text="🎓 Your buddy reached max level!" icon={icon} iconTextParts={iconTextParts} />}</b>
            <span>Move them into town and start a new buddy.</span>
          </div>
          <button className="done" id="gbtn" type="button">Graduate</button>
        </div>
        <footer className="verse-notices" id="verse-notices" aria-label="Bible source and copyright" />
      </main>
      <main id="pg-l" hidden={currentPage !== "l"}>
        <div id="leaderboard-summary" />
        <div id="lblist" />
        <div id="leaderboard-actions" />
      </main>
      {icon && createPortal(<BottomNav onNavigate={onNavigate} icon={icon} />, navTarget)}
    </>
  );
}

// Feature modules create roots in these containers as the bundle initializes.
flushSync(() => root.render(<AppShell />));

export function initAppShell(props) {
  flushSync(() => root.render(<AppShell {...props} />));
}
