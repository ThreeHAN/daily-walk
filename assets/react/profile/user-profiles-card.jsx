import { flushSync } from "react-dom";
import { createRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";
import { AccountActions } from "./account-actions.jsx";
import { ProfileList } from "./profile-list.jsx";

let root;
const state = { status: "Auto-saved ✓" };
let listRevision = 0;

function UserProfilesCard({ status, icon, iconTextParts, actions, list }) {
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

export function renderUserProfilesCard(update) {
  if (!root) root = createRoot(document.getElementById("user-profiles-card"));
  if (update.list) listRevision++;
  Object.assign(state, update);
  flushSync(() => root.render(<UserProfilesCard {...state} />));
}
