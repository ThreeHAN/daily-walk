import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

function WorldTownListContents({ towns, onTravel, icon, iconTextParts }) {
  const text = (value) => <IconText text={value} icon={icon} iconTextParts={iconTextParts} />;
  return towns.map((town) => (
    <div key={town.id} id={"wc-" + town.id}
      className={"wc" + (town.current ? " cur" : "") + (town.selected ? " sel" : "")}>
      <div className="wsw" style={{ background: town.background }} />
      <div className="winf">
        <b>{text(town.name)}</b>
        <small>{text(town.description)}</small>
        <div className="wbar2"><i style={{ width: town.percent + "%", background: town.color }} /></div>
        <span className="wtg">{text(town.status)}</span>
        <div className="wbud">{text(town.reward)}</div>
      </div>
      <button type="button" className={"wbt" + (town.canTravel ? " go" : "")}
        disabled={!town.canTravel} onClick={() => onTravel(town.id)}>
        {town.current ? "Here now" : town.canTravel ? "Travel here" : "Locked"}
      </button>
    </div>
  ));
}

export const WorldTownList = memo(function WorldTownList() {
  const townList = useStore(appStore, (state) => state.world.townList);
  return townList && <WorldTownListContents {...townList} />;
});

export function renderWorldTownList(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, townList: props } })));
}
