import { memo, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";

function TutorialContents({ step, index, total, ready, icon, onBack, onNext, onSkip }) {
  return (
    <>
    <div className="tour-spotlight" id="tour-spotlight" aria-hidden="true" />
    <div className="tour-card"
      role="dialog" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div className="tour-top">
        <span className="tour-step" id="tour-step">{index + 1} of {total}</span>
        <button className="tour-skip" id="tour-skip" type="button" onClick={onSkip}>Skip</button>
      </div>
      <div className="tour-heading">
        <div className="tour-icon" id="tour-icon" aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: icon(step.icon) }} />
        <h2 id="tour-title">{step.title}</h2>
      </div>
      <p id="tour-text">{ready ? step.after : step.before}</p>
      <div className="tour-actions">
        <button className="ubtn sec" id="tour-back" type="button" hidden={index === 0} onClick={onBack}>Back</button>
        <button className="done" id="tour-next" type="button" disabled={!ready} onClick={onNext}>
          {index === total - 1 ? "Finish" : "Next"}
        </button>
      </div>
    </div>
    </>
  );
}

export const Tutorial = memo(function Tutorial() {
  const tutorial = useStore(appStore, (state) => state.tutorial);
  const open = useStore(appStore, (state) => state.tutorialOpen);
  useLayoutEffect(() => {
    document.body.classList.toggle("tour-open", open);
    return () => document.body.classList.remove("tour-open");
  }, [open]);
  return <div className="tour" id="tour" hidden={!open}>{tutorial && <TutorialContents {...tutorial} />}</div>;
});

export function isTutorialOpen() {
  return appStore.getState().tutorialOpen;
}

export function setTutorialOpen(open) {
  if (appStore.getState().tutorialOpen === open) return;
  flushSync(() => appStore.setState({ tutorialOpen: open }));
}

export function renderTutorial(props) {
  flushSync(() => appStore.setState({ tutorial: props }));
}
