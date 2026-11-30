import { flushSync } from "react-dom";
import { createRoot } from "./react-root.js";
import { IconText } from "./icon-text.jsx";

const root = createRoot(document.getElementById("toast-root"));

function Toast({ message, visible, icon, iconTextParts }) {
  return (
    <div className={"toast" + (visible ? " show" : "")} id="toast">
      <IconText text={message} icon={icon} iconTextParts={iconTextParts} />
    </div>
  );
}

export function renderToast(props) {
  flushSync(() => root.render(<Toast {...props} />));
}
