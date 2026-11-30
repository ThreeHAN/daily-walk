import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "./icon-text.jsx";

function ToastContents({ message, visible, icon, iconTextParts }) {
  return (
    <div className={"toast" + (visible ? " show" : "")} id="toast">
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
