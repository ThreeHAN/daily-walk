import { Fragment, memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { FloatingXP } from "../progress/floating-xp.jsx";

function VisualEffectsContents({ effects, icon, iconTextParts }) {
  return effects.map((effect) => (
    <Fragment key={effect.id}>
      {effect.type === "xp"
        ? <FloatingXP {...effect} icon={icon} iconTextParts={iconTextParts} />
        : effect.particles.map((particle, index) => (
          <span key={index} className="cf" style={{
            left: effect.x,
            top: effect.y,
            background: particle.color,
            "--dx": particle.dx + "px",
            "--dy": particle.dy + "px",
            "--r": particle.rotation + "deg",
          }} />
        ))}
    </Fragment>
  ));
}

export const VisualEffects = memo(function VisualEffects() {
  const effects = useStore(appStore, (state) => state.visualEffects);
  return <div id="visual-effects-root">{effects && <VisualEffectsContents {...effects} />}</div>;
});

export function renderVisualEffects(props) {
  flushSync(() => appStore.setState({ visualEffects: props }));
}
