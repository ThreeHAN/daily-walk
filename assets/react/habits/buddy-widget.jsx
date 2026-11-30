import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";

const root = createRoot(document.getElementById("buddy"));
const state = { portrait: "", streak: 0, message: "", visible: false, fading: false };

function BuddyWidget({ portrait, streak, message, visible, fading, onToggle, onDismiss, onStreak, icon, iconTextParts }) {
  return (
    <>
      <button id="av" aria-label="Bible Buddy" onClick={onToggle}>
        <svg id="pal" width="56" height="64" viewBox="0 0 56 64" aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: portrait }} />
        <span className="dot" id="dot"></span>
        <span className="sb" id="sb" onClick={(event) => { event.stopPropagation(); onStreak(); }}>
          <IconText text={"🔥" + streak} icon={icon} iconTextParts={iconTextParts} />
        </span>
      </button>
      <div id="bubble" role="status" aria-live="polite"
        className={(visible ? "show" : "") + (fading ? " fading" : "")} onClick={onDismiss}>
        <IconText text={message} icon={icon} iconTextParts={iconTextParts} />
      </div>
    </>
  );
}

export function renderBuddyWidget(update) {
  Object.assign(state, update);
  flushSync(() => root.render(<BuddyWidget {...state} />));
}
