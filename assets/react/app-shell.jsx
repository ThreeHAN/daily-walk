import { createPortal, flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "./app-store.js";
import { BuddyWidget } from "./habits/buddy-widget.jsx";
import { DashboardShell } from "./habits/dashboard-shell.jsx";
import { HabitEditor } from "./habits/habit-editor.jsx";
import { LeaderboardShell } from "./leaderboard/leaderboard-shell.jsx";
import { BottomNav } from "./navigation/bottom-nav.jsx";
import { LevelUp } from "./progress/level-up.jsx";
import { StreakOverlay } from "./progress/streak-overlay.jsx";
import { IconText } from "./shared/icon-text.jsx";
import { createRoot, markReactRoot } from "./shared/react-root.js";
import { Toast } from "./shared/toast.jsx";
import { VisualEffects } from "./shared/visual-effects.jsx";
import { BuddyShell, StatsShell } from "./world/buddy-modal-shells.jsx";
import { DailyVerse } from "./world/daily-verse.jsx";
import { PeopleIndex } from "./world/people-index.jsx";
import { TownCompletion } from "./world/town-completion.jsx";
import { TownScene } from "./world/town-scene.jsx";
import { TownStatus } from "./world/town-status.jsx";
import { TravelOverlay } from "./world/travel-overlay.jsx";
import { WorldActions } from "./world/world-actions.jsx";
import { WorldMapShell } from "./world/world-map-shell.jsx";

const root = createRoot(document.getElementById("app-shell"));
const buddyTarget = markReactRoot(document.getElementById("buddy"));
const buddyDetailsTarget = markReactRoot(document.getElementById("bm"));
const buddyStatsTarget = markReactRoot(document.getElementById("sm"));
const peopleIndexTarget = markReactRoot(document.getElementById("ix"));
const habitEditorTarget = markReactRoot(document.getElementById("hm"));
const streakTarget = markReactRoot(document.getElementById("sp"));
const levelUpTarget = markReactRoot(document.getElementById("lu"));
const worldMapTarget = markReactRoot(document.getElementById("gl"));
const travelTarget = markReactRoot(document.getElementById("tv"));
const toastTarget = markReactRoot(document.getElementById("toast-root"));
const effectsTarget = markReactRoot(document.getElementById("visual-effects-root"));
const navTarget = markReactRoot(document.getElementById("nav"));
const addTarget = markReactRoot(document.getElementById("add-habit-control"));

function AppShell({ onNavigate, icon, iconTextParts }) {
  const currentPage = useStore(appStore, (state) => state.currentPage);
  return (
    <>
      {createPortal(<BuddyWidget />, buddyTarget)}
      {createPortal(<BuddyShell />, buddyDetailsTarget)}
      {createPortal(<StatsShell />, buddyStatsTarget)}
      {createPortal(<PeopleIndex />, peopleIndexTarget)}
      {createPortal(<HabitEditor />, habitEditorTarget)}
      {createPortal(<StreakOverlay />, streakTarget)}
      {createPortal(<LevelUp />, levelUpTarget)}
      {createPortal(<WorldMapShell />, worldMapTarget)}
      {createPortal(<TravelOverlay />, travelTarget)}
      {createPortal(<Toast />, toastTarget)}
      {createPortal(<VisualEffects />, effectsTarget)}
      <main id="pg-h" hidden={currentPage !== "h"}>
        <DashboardShell addTarget={addTarget} />
      </main>
      <main id="pg-t" hidden={currentPage !== "t"}>
        <TownStatus>
          <div className="scene" id="scene">
            <TownScene />
            <div id="walkers" data-legacy-dom="" />
          </div>
        </TownStatus>
        <WorldActions />
        <DailyVerse>
          <TownCompletion />
          <div className="gcard" id="gcard" hidden>
            <div>
              <b>{icon && <IconText text="🎓 Your buddy reached max level!" icon={icon} iconTextParts={iconTextParts} />}</b>
              <span>Move them into town and start a new buddy.</span>
            </div>
            <button className="done" id="gbtn" type="button">Graduate</button>
          </div>
        </DailyVerse>
      </main>
      <main id="pg-l" hidden={currentPage !== "l"}>
        <LeaderboardShell />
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
