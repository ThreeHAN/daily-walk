import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";
import { TravelLandscape } from "./travel-landscape.jsx";

const root = createRoot(document.getElementById("tv"));

function TravelOverlay({ name, description, hill, ground, foliage, icon, iconTextParts }) {
  return (
    <>
      <div id="travel-landscape" className="travel-landscape" aria-hidden="true">
        <TravelLandscape hill={hill} ground={ground} foliage={foliage} />
      </div>
      <div className="tvc">
        <i className="ic bal" data-i="balloon" dangerouslySetInnerHTML={{ __html: icon("balloon") }} />
        <div className="tvn" id="tvn">
          <IconText text={"Welcome to " + name} icon={icon} iconTextParts={iconTextParts} />
        </div>
        <div id="tvd"><IconText text={description} icon={icon} iconTextParts={iconTextParts} /></div>
      </div>
    </>
  );
}

export function renderTravelOverlay(props) {
  flushSync(() => root.render(<TravelOverlay {...props} />));
}
