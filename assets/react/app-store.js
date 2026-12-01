import { flushSync } from "react-dom";
import { createStore } from "zustand/vanilla";

export const appStore = createStore(() => ({
  currentPage: "h", dashboard: {}, leaderboard: {}, habitEditorOpen: false, profileOpen: false,
  streakOpen: false, streakTierClass: "", levelUpOpen: false, graduationOpen: false, tutorialOpen: false,
  world: { mapOpen: false, travelOpen: false, buddyOpen: false, buddyStatsOpen: false, peopleIndexOpen: false },
}));

const devtools = window.__REDUX_DEVTOOLS_EXTENSION__?.connect({
  name: "Daily Walk",
  features: { export: true },
  serialize: { options: false },
});

if (devtools) {
  devtools.init(appStore.getState());
  appStore.subscribe((state, previous) => {
    const changes = Object.keys(state).flatMap((key) => {
      if (state[key] === previous[key]) return [];
      if (key !== "world") return [key];
      return Object.keys(state.world)
        .filter((name) => name !== "globe" && state.world[name] !== previous.world[name])
        .map((name) => "world/" + name);
    });
    if (changes.length) devtools.send({ type: changes.join(", ") }, state);
  });
}

export function getCurrentPage() {
  return appStore.getState().currentPage;
}

export function setCurrentPage(page) {
  if (!["h", "t", "l"].includes(page)) throw new Error("Unknown page: " + page);
  flushSync(() => appStore.setState({ currentPage: page }));
}
