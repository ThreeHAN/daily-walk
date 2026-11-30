import { flushSync } from "react-dom";
import { createStore } from "zustand/vanilla";

export const appStore = createStore(() => ({ currentPage: "h", dashboard: {}, leaderboard: {}, world: {} }));

export function getCurrentPage() {
  return appStore.getState().currentPage;
}

export function setCurrentPage(page) {
  if (!["h", "t", "l"].includes(page)) throw new Error("Unknown page: " + page);
  flushSync(() => appStore.setState({ currentPage: page }));
}
