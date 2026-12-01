import { memo, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";

const initialBuddy = { portrait: "", streak: 0, message: "", visible: false, fading: false, hopRevision: 0 };

function BuddyContent({ portrait, streak, message, visible, fading, hopRevision, onToggle, onStreak, icon, iconTextParts }) {
  const avatar = useRef(null);
  const badge = useRef(null);
  const previousStreak = useRef(0);
  useLayoutEffect(() => {
    if (!hopRevision) return;
    const element = avatar.current;
    element.classList.remove("hop");
    void element.getBoundingClientRect();
    element.classList.add("hop");
    const timer = setTimeout(() => element.classList.remove("hop"), 750);
    return () => clearTimeout(timer);
  }, [hopRevision]);
  useLayoutEffect(() => {
    if (previousStreak.current === streak) return;
    previousStreak.current = streak;
    const element = badge.current;
    element.classList.remove("pulse");
    void element.getBoundingClientRect();
    element.classList.add("pulse");
  }, [streak]);
  return (
    <>
      <button id="av" aria-label="Bible Buddy" onClick={() => { hopBuddy(); toggleBuddyMessage(onToggle()); }}>
        <svg id="pal" ref={avatar} width="56" height="64" viewBox="0 0 56 64" aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: portrait }} />
        <span className="dot" id="dot"></span>
        <span className="sb" id="sb" ref={badge} onClick={(event) => { event.stopPropagation(); onStreak(); }}>
          <IconText text={"🔥" + streak} icon={icon} iconTextParts={iconTextParts} />
        </span>
      </button>
      <div id="bubble" role="status" aria-live="polite"
        className={(visible ? "show" : "") + (fading ? " fading" : "")} onClick={dismissBuddyMessage}>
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

export function hopBuddy() {
  flushSync(() => appStore.setState((state) => ({
    buddy: { ...initialBuddy, ...state.buddy, hopRevision: (state.buddy?.hopRevision ?? 0) + 1 },
  })));
}

let hideTimer;

export function showBuddyMessage(message) {
  clearTimeout(hideTimer);
  renderBuddyWidget({ message, visible: true, fading: false });
  hideTimer = setTimeout(() => {
    renderBuddyWidget({ fading: true });
    hideTimer = setTimeout(dismissBuddyMessage, 300);
  }, 10000);
}

export function replaceActiveBuddyMessage(message) {
  if (hideTimer === undefined || appStore.getState().buddy.fading) return false;
  renderBuddyWidget({ message });
  return true;
}

function dismissBuddyMessage() {
  clearTimeout(hideTimer);
  hideTimer = undefined;
  renderBuddyWidget({ visible: false, fading: false });
}

function toggleBuddyMessage(message) {
  if (appStore.getState().buddy.visible) {
    dismissBuddyMessage();
  } else {
    renderBuddyWidget({ message, visible: true, fading: false });
  }
}
