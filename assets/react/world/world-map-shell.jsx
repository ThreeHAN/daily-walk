import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";

const root = createRoot(document.getElementById("gl"));

function WorldMapShell({ helped, total, onClose, onPointerDown, onPointerMove, onPointerEnd, onSelect, icon, iconTextParts }) {
  return (
    <div className="glb">
      <button className="back" id="glx" type="button" onClick={onClose}>‹ Close</button>
      <h3 className="vt" id="glt"><IconText text="🌍 Your world" icon={icon} iconTextParts={iconTextParts} /></h3>
      <p className="how" id="glh">Drag side to side to spin · {helped} of {total} towns helped</p>
      <div className="gsv" id="gsv" onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
        <svg id="gsvg" viewBox="-26 0 292 240" aria-label="Interactive world globe" onClick={onSelect}></svg>
      </div>
      <div id="glist"></div>
    </div>
  );
}

export function renderWorldMapShell(props) {
  flushSync(() => root.render(<WorldMapShell {...props} />));
}
