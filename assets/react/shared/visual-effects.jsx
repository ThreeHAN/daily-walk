import { Fragment } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "./react-root.js";
import { FloatingXP } from "../progress/floating-xp.jsx";

const root = createRoot(document.getElementById("visual-effects-root"));

function VisualEffects({ effects, icon, iconTextParts }) {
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

export function renderVisualEffects(props) {
  flushSync(() => root.render(<VisualEffects {...props} />));
}
