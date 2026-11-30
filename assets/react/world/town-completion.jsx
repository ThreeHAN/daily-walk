import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";

const root = createRoot(document.getElementById("town-completion"));

function TownCompletion({ completed, rewards, onChooseNext }) {
  return (
    <div className="gcard ncard" id="ncard" hidden={!completed}>
      <div><b>Town helped!</b><span id="nct">{completed && `Your traveler earned ${rewards}. Choose your next town on the world map.`}</span></div>
      <button className="done" id="nbtn" type="button" onClick={onChooseNext}>Choose next</button>
    </div>
  );
}

export function renderTownCompletion(props) {
  flushSync(() => root.render(<TownCompletion {...props} />));
}
