import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";

function CompletionCard({ completed, rewards, onChooseNext }) {
  return (
    <div className="gcard ncard" id="ncard" hidden={!completed}>
      <div><b>Town helped!</b><span id="nct">{completed && `Your traveler earned ${rewards}. Choose your next town on the world map.`}</span></div>
      <button className="done" id="nbtn" type="button" onClick={onChooseNext}>Choose next</button>
    </div>
  );
}

export const TownCompletion = memo(function TownCompletion() {
  const completion = useStore(appStore, (state) => state.world.completion);
  return <div id="town-completion">{completion && <CompletionCard {...completion} />}</div>;
});

export function renderTownCompletion(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, completion: props } })));
}
