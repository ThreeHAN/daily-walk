import { IconText } from "../shared/icon-text.jsx";
import { SignInButtons } from "./auth-provider-options.jsx";
import { YouVersionSdkLogin } from "./youversion-sdk-login.jsx";

export function AccountPanel({
  supported, session, isYouVersionAccount, busy, client, signIn, signOut, linkStatus, linkError,
  linkBusy, syncBusy, syncStatus, syncError, cloudProfiles, selectedCloud, setSelectedCloud,
  sync, chooseCloudProfile, connectProfile, retryLink, authError, startup, sdkLogin, icon, iconTextParts,
}) {
  return <div className="acct-box">
    <div className="acct-h google-account-heading">
      <span className="google-account-icon" aria-hidden="true">
        {isYouVersionAccount ? <IconText text="📖" icon={icon} iconTextParts={iconTextParts} />
        : <svg viewBox="0 0 24 24">
          <path fill="#ea4335" d="M7 2h10v3H7zM4 5h4v3H4z" />
          <path fill="#fbbc05" d="M3 8h4v6H3z" />
          <path fill="#34a853" d="M4 14h4v3H4zM7 17h10v3H7z" />
          <path fill="#4285f4" d="M15 14h4v3h-4zM17 10h4v5h-4zM11 10h8v3h-8z" />
        </svg>}
      </span>
      <b>{session ? isYouVersionAccount ? "YouVersion account" : "Google account" : "Cloud account"}</b>
    </div>
    {!supported ? (
      <p className="auth-note">Sign-in requires the hosted site or local development server.</p>
    ) : (
      <>
        <p className="auth-note" aria-live="polite">
          {session ? "Signed in as " + (session.user.email || session.user.user_metadata?.name || "Cloud user") : "Not signed in"}
        </p>
        {session
          ? <button type="button" className="ubtn" disabled={busy || !client}
              onClick={signOut}>Sign out</button>
          : <SignInButtons disabled={busy || !client} onSignIn={signIn} />}{" "}
        {session && <p className="auth-note" aria-live="polite">{linkStatus}</p>}
        {session && <>
          <button type="button" className="ubtn" disabled={syncBusy || busy || linkBusy || !!linkError || !linkStatus}
            onClick={sync}>Sync now</button>{" "}
          <button type="button" className="ubtn sec" disabled={syncBusy || busy || linkBusy}
            onClick={chooseCloudProfile}>Choose cloud profile</button>
          {cloudProfiles && <>
            {cloudProfiles.length ? <>
              <p className="auth-note"><label>Cloud profile{" "}
                  <select value={selectedCloud} onChange={(event) => setSelectedCloud(event.target.value)}>
                    {cloudProfiles.map((profile) => <option key={profile.id} value={profile.id}>
                      {profile.display_name} · {profile.id.slice(0, 8)}
                    </option>)}
                  </select>
              </label></p>
              <button type="button" className="ubtn" disabled={syncBusy || !selectedCloud}
                onClick={connectProfile}>Connect profile</button>
            </> : <p className="auth-note">No cloud profiles found.</p>}
          </>}
          {syncStatus && <p className="auth-note" aria-live="polite">{syncStatus}</p>}
          {syncError && <p className="auth-error" role="alert">{syncError}</p>}
        </>}
        {session && linkError && <>
          <p className="auth-error" role="alert">{linkError}</p>
          <button type="button" className="ubtn" disabled={syncBusy || linkBusy} onClick={retryLink}>
            Retry linking
          </button>
        </>}
        {authError && <p className="auth-error" role="alert">{authError}</p>}
        {startup === "ready" && <YouVersionSdkLogin login={sdkLogin} />}
      </>
    )}
  </div>;
}
