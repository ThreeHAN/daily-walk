import { memo, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "./icon-text.jsx";

function ToastContents({ message, visible, revision, icon, iconTextParts }) {
  const element = useRef(null);
  useLayoutEffect(() => {
    if (!visible) return;
    const toast = element.current;
    // Restart the animation even when the message is unchanged.
    toast.classList.remove("show");
    void toast.getBoundingClientRect();
    toast.classList.add("show");
    const timer = setTimeout(() => {
      flushSync(() => appStore.setState((state) => ({ toast: { ...state.toast, visible: false } })));
    }, 2700);
    return () => clearTimeout(timer);
  }, [revision, visible]);
  return (
    <div className={"toast" + (visible ? " show" : "")} id="toast" ref={element}>
      <IconText text={message} icon={icon} iconTextParts={iconTextParts} />
    </div>
  );
}

export const Toast = memo(function Toast() {
  const toast = useStore(appStore, (state) => state.toast);
  return <div id="toast-root">{toast && <ToastContents {...toast} />}</div>;
});

export function renderToast(props) {
  flushSync(() => appStore.setState({ toast: props }));
}

export function showToast(props) {
  flushSync(() => appStore.setState((state) => ({
    toast: { ...props, visible: true, revision: (state.toast?.revision ?? 0) + 1 },
  })));
}
