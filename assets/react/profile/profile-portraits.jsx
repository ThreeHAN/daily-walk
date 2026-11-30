import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";

const stages = [
  { id: "profile-banner-stage", petId: "profile-banner-pet", width: 120, height: 136, viewBox: "0 0 56 64" },
  { id: "profile-wardrobe-stage", petId: "profile-wardrobe-pet", width: 84, height: 96, viewBox: "0 -6 56 70", label: "Traveler preview" },
  { id: "profile-info-stage", petId: "profile-info-pet", width: 84, height: 96, viewBox: "0 0 56 64" },
];

function ProfilePortrait({ stage, portrait, pet }) {
  return (
    <>
      <svg className="pv" width={stage.width} height={stage.height} viewBox={stage.viewBox}
        aria-label={stage.label} role={stage.label ? "img" : undefined}
        aria-hidden={stage.label ? undefined : "true"} dangerouslySetInnerHTML={{ __html: portrait }} />
      <span className="profile-pet" id={stage.petId} aria-hidden="true">
        {pet && <img src={pet.art + "?v=pixel-pets-1"} alt="" />}
      </span>
    </>
  );
}

export function renderProfilePortraits({ portrait, pet }) {
  stages.forEach((stage) => {
    if (!stage.root) stage.root = createRoot(document.getElementById(stage.id));
  });
  flushSync(() => stages.forEach((stage) => stage.root.render(
    <ProfilePortrait stage={stage} portrait={portrait} pet={pet} />,
  )));
}
