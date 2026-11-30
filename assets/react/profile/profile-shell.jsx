import { useLayoutEffect } from "react";
import { createPortal, flushSync } from "react-dom";
import { createRoot, markReactRoot } from "../shared/react-root.js";
import { LevelList } from "../progress/level-list.jsx";
import { ProfileBanner } from "./profile-banner.jsx";
import { ProfileInfo } from "./profile-info.jsx";
import { ProfileMenu } from "./profile-menu.jsx";
import { WardrobePanels } from "./wardrobe-panels.jsx";
import { WardrobeTabs } from "./wardrobe-tabs.jsx";

const root = createRoot(document.getElementById("profile-react-shell"));
const targets = Object.fromEntries([
  "profile-header", "v-menu", "v-wd", "v-info", "v-lv",
].map((id) => [id, markReactRoot(document.getElementById(id))]));
const state = { view: "menu" };
let bannerRevision = 0;
let infoRevision = 0;

function ProfileShell({ view, onClose, onBackToMenu, banner, menu, info, tabs, panels, levels }) {
  useLayoutEffect(() => {
    ["menu", "wd", "lv", "info"].forEach((name) => {
      document.getElementById("v-" + name).hidden = name !== view;
    });
  }, [view]);
  return (
    <>
      {onClose && createPortal(
        <>
          <button className="back" type="button"
            aria-label={view === "menu" ? "Back from profile" : "Back to profile menu"}
            onClick={view === "menu" ? onClose : onBackToMenu}>‹ Back</button>
        </>,
        targets["profile-header"],
      )}
      {createPortal(
        <>
          <div className="banner">
            <div className="stage" id="profile-banner-stage"></div>
            <div id="profile-banner">
              {banner && <ProfileBanner key={banner.revision} {...banner.props} />}
            </div>
          </div>
          <div id="profile-menu">{menu && <ProfileMenu {...menu} />}</div>
          <div id="google-auth"></div>
          <button className="done" id="pdone" type="button" onClick={onClose}>Done</button>
        </>,
        targets["v-menu"],
      )}
      {createPortal(
        <>
          <div className="stage sm" id="profile-info-stage"></div>
          <h3 className="vt">My info &amp; Profiles</h3>
          <div id="profile-info">
            {info && <ProfileInfo {...info.props} revision={info.revision} />}
          </div>
          <div id="user-profiles-card"></div>
        </>,
        targets["v-info"],
      )}
      {createPortal(
        <div className="wardrobe-layout">
          <div className="wardrobe-preview">
            <div className="stage sm" id="profile-wardrobe-stage"></div>
            <div id="wardrobe-subcategories">{tabs && <WardrobeTabs {...tabs} />}</div>
          </div>
          <div id="wbody">{panels && <WardrobePanels {...panels} />}</div>
        </div>,
        targets["v-wd"],
      )}
      {createPortal(
        <>
          <h3 className="vt">Levels &amp; rewards</h3>
          <p className="how">
            Earn XP: <b>+10</b> per habit, <b>+15</b> for finishing a group,{" "}
            <b>+30</b> for finishing your whole day.
          </p>
          <div id="lvlist">{levels && <LevelList {...levels} />}</div>
        </>,
        targets["v-lv"],
      )}
    </>
  );
}

export function renderProfile(update) {
  const next = { ...update };
  if (next.banner) next.banner = { props: next.banner, revision: ++bannerRevision };
  if (next.info) next.info = { props: next.info, revision: ++infoRevision };
  Object.assign(state, next);
  flushSync(() => root.render(<ProfileShell {...state} />));
}
