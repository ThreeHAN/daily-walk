import { IconText } from "../shared/icon-text.jsx";

export function FloatingXP({ x, y, text, icon, iconTextParts }) {
  return (
    <span className="fxp" style={{ left: x, top: y }}>
      <IconText text={text} icon={icon} iconTextParts={iconTextParts} />
    </span>
  );
}
