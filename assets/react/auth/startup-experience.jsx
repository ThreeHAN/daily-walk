import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AvatarSetup, HabitSetup } from "./onboarding.jsx";
import { SignInButtons } from "./auth-provider-options.jsx";
import { YouVersionSdkLogin } from "./youversion-sdk-login.jsx";

function StartupPage({ children, step }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.focus();
  }, []);
  return createPortal(
    <main ref={ref} tabIndex={-1} className={"startup-page startup-page--" + step}
      aria-labelledby="startup-title">
      <div className="startup-page-content">{children}</div>
    </main>,
    document.body,
  );
}

export function StartupExperience({
  flow, supported, client, busy, signIn, sdkLogin, appearanceOptions, renderAvatar,
  habitGroups, habitIcons, defaultHabitIcons, habitGroupIcons, icon, iconTextParts, authError,
}) {
  const {
    startup, startupProfiles, startupSelected, setStartupSelected, startupError,
    appearance, name, habits, customHabitGroups, removedDefaultHabitGroups, updateOnboarding,
    useLocalProfile, selectStartupProfile, createCloudProfile, retryStartup,
  } = flow;

  if (startup === "ready") return null;
  return <StartupPage key={startup} step={startup}>
    <h2 id="startup-title">{startup === "welcome" ? "Ready to begin your journey with Steadfast Steps?"
      : startup === "avatar" ? "Edit your avatar" : startup === "habits" ? "Your habits" : "Welcome to Daily Walk"}</h2>
    {startup === "welcome" && <button type="button" className="ubtn"
      onClick={() => updateOnboarding("avatar")}>Ready</button>}
    {startup === "avatar" && <AvatarSetup name={name} appearance={appearance} options={appearanceOptions}
      renderAvatar={renderAvatar}
      onNameChange={(value) => updateOnboarding("avatar", appearance, habits, customHabitGroups, removedDefaultHabitGroups, value)}
      onChange={(key, value) => updateOnboarding("avatar", { ...appearance, [key]: value })}
      onBack={() => updateOnboarding("welcome")}
      onNext={(value) => updateOnboarding("habits", appearance, habits, customHabitGroups, removedDefaultHabitGroups, value)} />}
    {startup === "habits" && <HabitSetup habits={habits}
      groups={[...habitGroups.filter((group) => !removedDefaultHabitGroups.includes(group.id)), ...customHabitGroups]}
      customGroups={customHabitGroups} removedGroups={removedDefaultHabitGroups} storageError={startupError}
      icons={habitIcons} defaultIcons={defaultHabitIcons} groupIcons={habitGroupIcons}
      icon={icon} iconTextParts={iconTextParts}
      onChange={(next, groups = customHabitGroups, removed = removedDefaultHabitGroups) =>
        updateOnboarding("habits", appearance, next, groups, removed)}
      onBack={() => updateOnboarding("avatar")} onNext={() => updateOnboarding("choice")} />}
    {startup === "choice" && <>
      <p>Sign in to use your cloud profile, or continue with a profile on this device.</p>
      {supported && <SignInButtons disabled={busy || !client} onSignIn={signIn} />}
      {!supported && <p className="auth-note">Sign-in requires the hosted site or local development server.</p>}
      <button type="button" className="ubtn sec" onClick={useLocalProfile}>Continue locally</button>
      {supported && <YouVersionSdkLogin login={sdkLogin} />}
    </>}
    {(startup === "checking" || startup === "opening") && <p aria-live="polite">Checking your account and profiles…</p>}
    {startup === "profiles" && <>
      <p>Choose the cloud profile you want to open.</p>
      <label>Cloud profile{" "}
        <select value={startupSelected} onChange={(event) => setStartupSelected(event.target.value)}>
          {startupProfiles.map((profile) => <option key={profile.id} value={profile.id}>
            {profile.display_name} · {profile.id.slice(0, 8)}
          </option>)}
        </select>
      </label>
      <button type="button" className="ubtn" disabled={!startupSelected} onClick={selectStartupProfile}>Open profile</button>
    </>}
    {startup === "empty" && <>
      <p>This account has no cloud profiles yet.</p>
      <button type="button" className="ubtn" onClick={createCloudProfile}>Create cloud profile</button>
      <button type="button" className="ubtn sec" onClick={useLocalProfile}>Continue locally</button>
    </>}
    {startup === "error" && <>
      <button type="button" className="ubtn" onClick={retryStartup}>Retry</button>
      <button type="button" className="ubtn sec" onClick={useLocalProfile}>Continue locally</button>
    </>}
    {startup === "setup-error" && <button type="button" className="ubtn" onClick={retryStartup}>Retry</button>}
    {(startupError || authError) && <p className="auth-error" role="alert">{startupError || authError}</p>}
  </StartupPage>;
}
