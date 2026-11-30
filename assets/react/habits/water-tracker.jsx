import { Fragment } from "react";
import { IconText } from "../shared/icon-text.jsx";

export function WaterTracker({ cups, lastCup, onSelect, icon, iconTextParts, revision }) {
  return (
    <>
      <div className="xh">
        <b><IconText text="💧 Water" icon={icon} iconTextParts={iconTextParts} /></b>
        <span id="wn">{cups} / 8 cups</span>
      </div>
      <div className="cups" id="cups">
        <Fragment key={revision}>
          {Array.from({ length: 8 }, (_, index) => (
            <button
              key={index}
              type="button"
              className={"cup" + (index < cups ? " full" : "") + (index === lastCup ? " pop" : "")}
              aria-label={"Cup " + (index + 1)}
              onClick={() => onSelect(index)}
            >
              <i />
            </button>
          ))}
        </Fragment>
      </div>
    </>
  );
}
