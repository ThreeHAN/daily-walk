import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";

const root = createRoot(document.getElementById("floating-xp-root"));

function FloatingXP({ items, icon, iconTextParts }) {
  return items.map(({ id, x, y, text }) => (
    <span key={id} className="fxp" style={{ left: x, top: y }}>
      <IconText text={text} icon={icon} iconTextParts={iconTextParts} />
    </span>
  ));
}

export function renderFloatingXP(props) {
  flushSync(() => root.render(<FloatingXP {...props} />));
}
