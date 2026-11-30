import { IconText } from "../shared/icon-text.jsx";

export function ProfileStatus({ name, status, icon, iconTextParts }) {
  return (
    <>
      <span className="ubl">
        <i className="ubdot" />
        <span id="ubname"><IconText text={name} icon={icon} iconTextParts={iconTextParts} /></span>
      </span>
      <span className="ubr" id="ubstat" role="status" aria-live="polite">
        <IconText text={status} icon={icon} iconTextParts={iconTextParts} />
      </span>
    </>
  );
}
