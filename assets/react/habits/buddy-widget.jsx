import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

const initialBuddy = { portrait: "", streak: 0, message: "", visible: false, fading: false };

function BuddyContent({ portrait, streak, message, visible, fading, onToggle, onDismiss, onStreak, icon, iconTextParts }) {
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

export const BuddyWidget = memo(function BuddyWidget() {
  const buddy = useStore(appStore, (state) => state.buddy);
  return <div id="buddy">{buddy && <BuddyContent {...buddy} />}</div>;
});

export function renderBuddyWidget(update) {
  flushSync(() => appStore.setState((state) => ({ buddy: { ...initialBuddy, ...state.buddy, ...update } })));
}
