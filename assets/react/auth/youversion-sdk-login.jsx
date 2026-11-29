import { useEffect, useState } from "react";
import { YouVersionAPIUsers, YouVersionPlatformConfiguration } from "@youversion/platform-core";

const appKey = window.DailyWalkYouVersionAppKey ?? import.meta.env.VITE_YOUVERSION_APP_KEY;
export const isYouVersionSdkCallback = new URLSearchParams(window.location.search).get("auth") === "youversion-sdk";

export function useYouVersionSdkLogin(supported) {
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(supported);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supported) return;
    let active = true;
    YouVersionPlatformConfiguration.appKey = appKey || null;

    async function initialize() {
      try {
        if (isYouVersionSdkCallback) await YouVersionAPIUsers.handleAuthCallback();
        const profile = YouVersionAPIUsers.getStoredUserInfo();
        if (active && profile && YouVersionPlatformConfiguration.accessToken &&
            !YouVersionAPIUsers.isTokenExpired()) setUser(profile);
      } catch {
        // SDK errors may include token-response data; do not log their contents.
        console.error("YouVersion SDK test callback failed");
        if (active) setError("YouVersion SDK login failed. Please try again.");
        const cleanUrl = new URL(window.location.href);
        cleanUrl.search = "";
        window.history.replaceState({}, "", cleanUrl.href);
      } finally {
        if (active) setBusy(false);
      }
    }
    initialize();
    return () => { active = false; };
  }, [supported]);

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      if (!appKey) throw new Error("YouVersion App Key is not configured");
      const callback = new URL(".", window.location.href);
      callback.searchParams.set("auth", "youversion-sdk");
      await YouVersionAPIUsers.signIn(callback.href, ["openid", "profile", "email"]);
    } catch {
      console.error("Could not start YouVersion SDK test login");
      setError(appKey ? "Could not start YouVersion SDK login. Please try again."
        : "Configure the YouVersion App Key before testing SDK login.");
      setBusy(false);
    }
  }

  function signOut() {
    setError("");
    try {
      YouVersionAPIUsers.signOut();
      if (YouVersionPlatformConfiguration.accessToken || YouVersionPlatformConfiguration.refreshToken ||
          YouVersionAPIUsers.getStoredUserInfo()) throw new Error("SDK session could not be cleared");
      setUser(null);
    } catch {
      console.error("Could not clear YouVersion SDK test session");
      setError("Could not clear the SDK session. Check browser storage and try again.");
    }
  }

  return { user, busy, error, signIn, signOut };
}

export function YouVersionSdkLogin({ login }) {
  if (window.DailyWalkShowYouVersionSdkLogin !== true) return null;
  return <div className="youversion-sdk-test">
    <p className="auth-note">
      Temporary YouVersion SDK test only. This does not sign in to Supabase or sync profiles.
      The SDK saves its separate session in browser storage.
    </p>
    {login.user && <p className="auth-note" role="status">
      SDK reports sign-in as {login.user.name || login.user.email || "YouVersion user"}.
      This identity has not been verified by Supabase.
    </p>}
    <button type="button" className="ubtn sec" disabled={login.busy}
      onClick={login.user ? login.signOut : login.signIn}>
      {login.user ? "Sign out of YouVersion SDK test" : "Test YouVersion SDK login"}
    </button>
    {login.error && <p className="auth-error" role="alert">{login.error}</p>}
  </div>;
}
