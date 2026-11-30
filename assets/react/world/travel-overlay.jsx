import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { TravelLandscape } from "./travel-landscape.jsx";

function TravelContents({ name, description, hill, ground, foliage, icon, iconTextParts }) {
  return (
    <>
      <div id="travel-landscape" className="travel-landscape" aria-hidden="true">
        <TravelLandscape hill={hill} ground={ground} foliage={foliage} />
      </div>
      <div className="tvc">
        <i className="ic bal" data-i="balloon" dangerouslySetInnerHTML={{ __html: icon("balloon") }} />
        <div className="tvn" id="tvn">
          <IconText text={"Welcome to " + name} icon={icon} iconTextParts={iconTextParts} />
        </div>
        <div id="tvd"><IconText text={description} icon={icon} iconTextParts={iconTextParts} /></div>
      </div>
    </>
  );
}

export const TravelOverlay = memo(function TravelOverlay() {
  const travel = useStore(appStore, (state) => state.world.travel);
  const open = useStore(appStore, (state) => state.world.travelOpen);
  return <div className={"tv" + (open ? " show" : "")} id="tv"
    style={travel ? { background: travel.background } : undefined}>
    {travel && <TravelContents {...travel} />}
  </div>;
});

export function renderTravelOverlay(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, travel: props, travelOpen: true } })));
}

export function closeTravelOverlay() {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, travelOpen: false } })));
}
