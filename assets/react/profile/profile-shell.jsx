import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { SupabaseAuth } from "../auth/supabase-auth.jsx";
import { LevelList } from "../progress/level-list.jsx";
import { ProfileBanner } from "./profile-banner.jsx";
import { ProfileInfo } from "./profile-info.jsx";
import { ProfileMenu } from "./profile-menu.jsx";
import { ProfilePortrait } from "./profile-portraits.jsx";
import { UserProfilesCard } from "./user-profiles-card.jsx";
import { WardrobePanels } from "./wardrobe-panels.jsx";
import { WardrobeTabs } from "./wardrobe-tabs.jsx";

let bannerRevision = 0;
let infoRevision = 0;

function ProfileContents({ view, onClose, onBackToMenu, banner, menu, info, tabs, panels, levels }) {
  return (
    <>
      <div className="profile-header" id="profile-header">
        {onClose &&
          <button className="back" type="button"
            aria-label={view === "menu" ? "Back from profile" : "Back to profile menu"}
            onClick={view === "menu" ? onClose : onBackToMenu}>‹ Back</button>}
      </div>
      <div className="sheet">
        <div id="v-menu" hidden={view !== "menu"}>
          <div className="banner">
            <div className="stage" id="profile-banner-stage"><ProfilePortrait stage="banner" /></div>
            <div id="profile-banner">
              {banner && <ProfileBanner key={banner.revision} {...banner.props} />}
            </div>
          </div>
          <div id="profile-menu">{menu && <ProfileMenu {...menu} />}</div>
          <div id="google-auth"><SupabaseAuth /></div>
          <button className="done" id="pdone" type="button" onClick={onClose}>Done</button>
        </div>
        <div id="v-wd" role="region" aria-label="Wardrobe" hidden={view !== "wd"}>
          <div className="wardrobe-layout">
            <div className="wardrobe-preview">
              <div className="stage sm" id="profile-wardrobe-stage"><ProfilePortrait stage="wardrobe" /></div>
              <div id="wardrobe-subcategories">{tabs && <WardrobeTabs {...tabs} />}</div>
            </div>
            <div id="wbody">{panels && <WardrobePanels {...panels} />}</div>
          </div>
        </div>
        <div id="v-lv" hidden={view !== "lv"}>
          <h3 className="vt">Levels &amp; rewards</h3>
          <p className="how">
            Earn XP: <b>+10</b> per habit, <b>+15</b> for finishing a group,{" "}
            <b>+30</b> for finishing your whole day.
          </p>
          <div id="lvlist">{levels && <LevelList {...levels} />}</div>
        </div>
        <div id="v-info" hidden={view !== "info"}>
          <div className="stage sm" id="profile-info-stage"><ProfilePortrait stage="info" /></div>
          <h3 className="vt">My info &amp; Profiles</h3>
          <div id="profile-info">
            {info && <ProfileInfo {...info.props} revision={info.revision} />}
          </div>
          <div id="user-profiles-card"><UserProfilesCard /></div>
        </div>
      </div>
    </>
  );
}

export const ProfileShell = memo(function ProfileShell() {
  const profile = useStore(appStore, (state) => state.profile);
  const open = useStore(appStore, (state) => state.profileOpen);
  return <div className={"profile-screen" + (open ? " show" : "")} id="pm" role="region" aria-label="Profile">
    {profile && <ProfileContents {...profile} />}
  </div>;
});

export function setProfileOpen(open) {
  if (appStore.getState().profileOpen === open) return;
  flushSync(() => appStore.setState({ profileOpen: open }));
}

export function renderProfile(update) {
  const next = { ...update };
  if (next.banner) next.banner = { props: next.banner, revision: ++bannerRevision };
  if (next.info) next.info = { props: next.info, revision: ++infoRevision };
  flushSync(() => appStore.setState((state) => ({
    profile: { view: "menu", ...state.profile, ...next },
  })));
}
