import { memo } from "react";
import { flushSync } from "react-dom";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { AccountActions } from "./account-actions.jsx";
import { ProfileList } from "./profile-list.jsx";

function UserProfilesCardContents({ status, icon, iconTextParts, actions, list, listRevision }) {
  return (
    <div className="acct-box">
      <div className="acct-h">
        <b><IconText text="👥 User Profiles" icon={icon} iconTextParts={iconTextParts} /></b>
        <span id="syncst"><IconText text={status} icon={icon} iconTextParts={iconTextParts} /></span>
      </div>
      <div className="how" style={{ textAlign: "left", marginBottom: 8 }}>
        Each user has their own traveler, people met, habits, towns, XP,
        water, and journal saved separately.
      </div>
      <div id="ulist">{list && <ProfileList key={listRevision} {...list} />}</div>
      <div className="acct-act" id="account-actions">{actions && <AccountActions {...actions} />}</div>
    </div>
  );
}

export const UserProfilesCard = memo(function UserProfilesCard() {
  const card = useStore(appStore, (state) => state.userProfilesCard);
  return card && <UserProfilesCardContents {...card.props} listRevision={card.listRevision} />;
});

export function renderUserProfilesCard(update) {
  flushSync(() => appStore.setState((state) => ({
    userProfilesCard: {
      props: { status: "Auto-saved ✓", ...state.userProfilesCard?.props, ...update },
      listRevision: (state.userProfilesCard?.listRevision ?? 0) + (update.list ? 1 : 0),
    },
  })));
}
