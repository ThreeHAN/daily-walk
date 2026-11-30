import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";

const stages = {
  banner: { petId: "profile-banner-pet", width: 120, height: 136, viewBox: "0 0 56 64" },
  wardrobe: { petId: "profile-wardrobe-pet", width: 84, height: 96, viewBox: "0 -6 56 70", label: "Traveler preview" },
  info: { petId: "profile-info-pet", width: 84, height: 96, viewBox: "0 0 56 64" },
};

function ProfilePortraitContents({ stage, portrait, pet }) {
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

export const ProfilePortrait = memo(function ProfilePortrait({ stage }) {
  const portrait = useStore(appStore, (state) => state.profilePortraits);
  return portrait && <ProfilePortraitContents stage={stages[stage]} {...portrait} />;
});

export function renderProfilePortraits(props) {
  flushSync(() => appStore.setState({ profilePortraits: props }));
}
