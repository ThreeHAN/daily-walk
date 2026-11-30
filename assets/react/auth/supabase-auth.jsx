import { memo } from "react";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { AccountPanel } from "./account-panel.jsx";
import { useYouVersionSdkLogin } from "./youversion-sdk-login.jsx";
import { StartupExperience } from "./startup-experience.jsx";
import { useProfileSyncController } from "./use-profile-sync-controller.jsx";
import { useStartupFlow } from "./use-startup-flow.jsx";
import { useSupabaseSession } from "./use-supabase-session.jsx";

function SupabaseAuthContents({
  getLocalProfile, getSyncLocalProfile, getSyncTargets, replaceLocalProfile, backupCloudProfile,
  hasCurrentLink, finishStartup, openCloudProfile, setSyncStatus: setBarSyncStatus,
  needsOnboarding, appearanceDefaults, appearanceOptions, renderAvatar,
  habitDefaults, habitGroups, habitIcons, defaultHabitIcons, habitGroupIcons, icon, iconTextParts,
}) {
  const supported = window.location.protocol === "https:" || window.location.protocol === "http:";
  const auth = useSupabaseSession(supported);
  const sdkLogin = useYouVersionSdkLogin(supported);
  const flow = useStartupFlow({
    busy: auth.busy, client: auth.client, session: auth.session, sessionRef: auth.sessionRef,
    needsOnboarding, appearanceDefaults, appearanceOptions, habitDefaults, habitGroups,
    hasCurrentLink, finishStartup, openCloudProfile,
  });
  const sync = useProfileSyncController({
    client: auth.client, session: auth.session, sessionRef: auth.sessionRef, startup: flow.startup,
    getLocalProfile, getSyncLocalProfile, getSyncTargets, replaceLocalProfile, backupCloudProfile,
    setBarSyncStatus,
  });
  const isYouVersionAccount = auth.session?.user.app_metadata?.provider === "custom:youversion";

  return <>
    <StartupExperience
      flow={flow} supported={supported} client={auth.client} busy={auth.busy}
      signIn={auth.signIn} sdkLogin={sdkLogin} appearanceOptions={appearanceOptions}
      renderAvatar={renderAvatar} habitGroups={habitGroups} habitIcons={habitIcons}
      defaultHabitIcons={defaultHabitIcons} habitGroupIcons={habitGroupIcons}
      icon={icon} iconTextParts={iconTextParts} authError={auth.error}
    />
    <AccountPanel
      supported={supported} session={auth.session} isYouVersionAccount={isYouVersionAccount}
      busy={auth.busy} client={auth.client} signIn={auth.signIn} signOut={auth.signOut}
      linkStatus={sync.linkStatus} linkError={sync.linkError} linkBusy={sync.linkBusy}
      syncBusy={sync.syncBusy} syncStatus={sync.syncStatus} syncError={sync.syncError}
      cloudProfiles={sync.cloudProfiles} selectedCloud={sync.selectedCloud}
      setSelectedCloud={sync.setSelectedCloud} sync={sync.sync}
      chooseCloudProfile={sync.chooseCloudProfile} connectProfile={sync.connectProfile}
      retryLink={sync.retryLink} authError={auth.error} startup={flow.startup}
      sdkLogin={sdkLogin} icon={icon} iconTextParts={iconTextParts}
    />
  </>;
}

export const SupabaseAuth = memo(function SupabaseAuth() {
  const auth = useStore(appStore, (state) => state.supabaseAuth);
  return auth && <SupabaseAuthContents {...auth} />;
});

export function renderSupabaseAuth(props) {
  appStore.setState({ supabaseAuth: props });
}
