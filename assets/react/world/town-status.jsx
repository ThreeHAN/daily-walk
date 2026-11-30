import { useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

let revision = 0;

function TownCounters({ houses, people, xp, icon, iconTextParts, revision }) {
  const [counts, setCounts] = useState([0, 0, 0]);

  useLayoutEffect(() => {
    const targets = [houses, people, xp];
    const steps = targets.map((value) => Math.max(1, Math.ceil(value / 15)));
    let values = [0, 0, 0];
    setCounts(values);
    if (targets.every((value) => value === 0)) return;
    const timer = setInterval(() => {
      values = values.map((value, index) => Math.min(targets[index], value + steps[index]));
      setCounts(values);
      if (values.every((value, index) => value >= targets[index])) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [houses, people, xp, revision]);

  return ["🏠 Houses", "👥 People in town", "⭐ Town XP"].map((label, index) => (
    <div key={label}>
      <b id={"tc" + (index + 1)}>{counts[index]}</b>
      <span><IconText text={label} icon={icon} iconTextParts={iconTextParts} /></span>
    </div>
  ));
}

function TownStatusDetails({ region, town, percent, progress }) {
  return (
    <>
      <div className="top">
        <div>
          <h1>Traveler's World</h1>
          <p className="sub" id="tsub">{region}</p>
        </div>
        <span className="tlv" id="tlv">{Math.floor(percent)}% helped</span>
      </div>
      <div className="hero tc">
        <div className="hl">
          <span className="lvb" id="tnm">Town help</span><b id="tnb">{town}</b>
          <span className="xpn" id="tnx">{progress}</span>
        </div>
        <div className="xbar"><i id="tbar" style={{ width: percent + "%" }} /></div>
      </div>
    </>
  );
}

export function TownStatus({ children }) {
  const status = useStore(appStore, (state) => state.world.status);
  return (
    <>
      <div id="world-status">{status && <TownStatusDetails {...status} />}</div>
      {children}
      <div className="tstats" id="town-stats">{status && <TownCounters {...status} />}</div>
    </>
  );
}

export function renderTownStatus(props) {
  const status = { ...props, revision: ++revision };
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, status } })));
}
