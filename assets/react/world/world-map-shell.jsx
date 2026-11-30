import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { Globe } from "./globe.jsx";
import { WorldTownList } from "./world-town-list.jsx";

function WorldMapContent({ helped, total, onClose, onPointerDown, onPointerMove, onPointerEnd, onSelect, icon, iconTextParts }) {
  return (
    <div className="glb">
      <button className="back" id="glx" type="button" onClick={onClose}>‹ Close</button>
      <h3 className="vt" id="glt"><IconText text="🌍 Your world" icon={icon} iconTextParts={iconTextParts} /></h3>
      <p className="how" id="glh">Drag side to side to spin · {helped} of {total} towns helped</p>
      <div className="gsv" id="gsv" onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
        <svg id="gsvg" viewBox="-26 0 292 240" aria-label="Interactive world globe" onClick={onSelect}>
          <Globe />
        </svg>
      </div>
      <div id="glist"><WorldTownList /></div>
    </div>
  );
}

export const WorldMapShell = memo(function WorldMapShell() {
  const map = useStore(appStore, (state) => state.world.map);
  const open = useStore(appStore, (state) => state.world.mapOpen);
  return <div className={"gl" + (open ? " show" : "")} id="gl">{map && <WorldMapContent {...map} />}</div>;
});

export function renderWorldMapShell(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, map: props } })));
}

export function isWorldMapOpen() {
  return !!appStore.getState().world.mapOpen;
}

export function setWorldMapOpen(open) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, mapOpen: open } })));
}
