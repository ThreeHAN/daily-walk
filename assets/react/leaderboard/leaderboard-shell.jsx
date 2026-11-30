import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { LeaderboardActions } from "./leaderboard-actions.jsx";
import { LeaderboardList } from "./leaderboard-list.jsx";
import { LeaderboardSummary } from "./leaderboard-summary.jsx";

let listRevision = 0;
const Actions = memo(LeaderboardActions);
const List = memo(LeaderboardList);
const Summary = memo(LeaderboardSummary);

export function LeaderboardShell() {
  const { summary, list, actions } = useStore(appStore, (state) => state.leaderboard);
  return (
    <>
      <div id="leaderboard-summary">{summary && <Summary {...summary} />}</div>
      <div id="lblist">{list && <List key={listRevision} {...list} />}</div>
      <div id="leaderboard-actions">{actions && <Actions {...actions} />}</div>
    </>
  );
}

function updateLeaderboard(update) {
  flushSync(() => appStore.setState((state) => ({ leaderboard: { ...state.leaderboard, ...update } })));
}

export function renderLeaderboardSummary(summary) { updateLeaderboard({ summary }); }
export function renderLeaderboardList(list) {
  listRevision++;
  updateLeaderboard({ list });
}
export function renderLeaderboardActions(actions) { updateLeaderboard({ actions }); }
