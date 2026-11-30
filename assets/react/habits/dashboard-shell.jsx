import { memo } from "react";
import { createPortal, flushSync } from "react-dom";
import { createRoot, markReactRoot } from "../shared/react-root.js";
import { ProfileStatus } from "../profile/profile-status.jsx";
import { LevelHero } from "../progress/level-hero.jsx";
import { AddHabitControl, DashboardControls, ResetControl } from "./dashboard-controls.jsx";
import { DashboardHeading } from "./dashboard-heading.jsx";
import { HabitList } from "./habit-list.jsx";
import { Journal } from "./journal.jsx";
import { ProgressSummary } from "./progress-summary.jsx";
import { WaterTracker } from "./water-tracker.jsx";
import { WeeklyChart } from "./weekly-chart.jsx";

const root = createRoot(document.getElementById("pg-h"));
const addTarget = markReactRoot(document.getElementById("add-habit-control"));
const state = {};
let listRevision = 0;
let waterRevision = 0;
let journalRevision = 0;
let weekRevision = 0;
const Heading = memo(DashboardHeading);
const Controls = memo(DashboardControls);
const Status = memo(ProfileStatus);
const Hero = memo(LevelHero);
const Progress = memo(ProgressSummary);
const List = memo(HabitList);
const Water = memo(WaterTracker);
const JournalView = memo(Journal);
const Week = memo(WeeklyChart);

function DashboardShell({ heading, controls, status, hero, progress, list, water, journal, week }) {
  return (
    <>
      <div className="top">
        <div id="dashboard-heading">{heading && <Heading {...heading} />}</div>
        <div className="pbs" id="dashboard-controls">{controls && <Controls {...controls} />}</div>
      </div>
      <div className="ubar" id="ubar" role="button" tabIndex={0}
        aria-label="Switch user profile or check saved data">{status && <Status {...status} />}</div>
      <div className="hero" id="hero">{hero && <Hero {...hero} />}</div>
      <div id="progress-summary">{progress && <Progress {...progress} />}</div>
      <div id="list">{list && <List key={listRevision} {...list} />}</div>
      <div id="water-journal">
        <div className="xc" id="water-card">{water && <Water {...water} revision={waterRevision} />}</div>
        <div className="xc" id="journal">{journal && <JournalView {...journal} revision={journalRevision} />}</div>
      </div>
      <div className="xc" id="week">{week && <Week key={weekRevision} {...week} />}</div>
      <div id="reset-control">{controls && <ResetControl {...controls} />}</div>
      {controls && createPortal(<AddHabitControl {...controls} />, addTarget)}
    </>
  );
}

function updateDashboard(update) {
  Object.assign(state, update);
  flushSync(() => root.render(<DashboardShell {...state} />));
}

export function initDashboardShell() {
  updateDashboard({});
}

export function renderDashboardHeading(heading) { updateDashboard({ heading }); }
export function renderDashboardControls(controls) { updateDashboard({ controls }); }
export function renderProfileStatus(status) { updateDashboard({ status }); }
export function renderLevelHero(hero) { updateDashboard({ hero }); }
export function renderProgressSummary(progress) { updateDashboard({ progress }); }
export function renderHabitList(list) {
  listRevision++;
  updateDashboard({ list });
  return document.querySelector("#list .bounceG");
}
export function renderWater(water) {
  waterRevision++;
  updateDashboard({ water });
}
export function renderJournal(journal) {
  journalRevision++;
  updateDashboard({ journal });
}
export function renderWeeklyChart(week) {
  weekRevision++;
  updateDashboard({ week });
}
