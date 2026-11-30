import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { LevelTitle } from "./level-title.jsx";

function LevelUpContents({ level, title, unlocks, icon, iconTextParts, portrait, onDone }) {
  const message = level >= 10
    ? "Max level! Keep helping towns and exploring the world."
    : unlocks.length
      ? "Unlocked: " + unlocks.join(", ")
      : "Keep going, more rewards are ahead!";
  return (
    <div className="luc">
      <svg className="pv" width="110" height="124" viewBox="0 0 56 64"
        aria-hidden="true" dangerouslySetInnerHTML={{ __html: portrait }} />
      <div className="lut1">LEVEL UP!</div>
      <div className="lun" id="lun">{level}</div>
      <div className="lut2" id="lut"><LevelTitle level={level}>{title}</LevelTitle></div>
      <p id="luu"><IconText text={message} icon={icon} iconTextParts={iconTextParts} /></p>
      <button className="done" id="lugo" type="button" onClick={onDone}>Awesome!</button>
    </div>
  );
}

export const LevelUp = memo(function LevelUp() {
  const levelUp = useStore(appStore, (state) => state.levelUp);
  const open = useStore(appStore, (state) => state.levelUpOpen);
  return <div className={"lvup" + (open ? " show" : "")} id="lu">{levelUp && <LevelUpContents {...levelUp} />}</div>;
});

export function setLevelUpOpen(open) {
  flushSync(() => appStore.setState({ levelUpOpen: open }));
}

export function renderLevelUp(props) {
  flushSync(() => appStore.setState((state) => ({ levelUp: { ...state.levelUp, ...props } })));
}
