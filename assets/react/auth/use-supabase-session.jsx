import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { isYouVersionSdkCallback } from "./youversion-sdk-login.jsx";
import { supabaseConfig } from "./auth-providers.js";

export function useSupabaseSession(supported) {
  const [client, setClient] = useState(null);
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const sessionRef = useRef(null);

  useEffect(() => {
    if (!supported) {
      setBusy(false);
      return;
    }

    const supabase = createClient(supabaseConfig.projectUrl, supabaseConfig.publishableKey, {
      auth: { flowType: "pkce", detectSessionInUrl: !isYouVersionSdkCallback },
    });
    setClient(supabase);
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        sessionRef.current = nextSession;
        setSession(nextSession);
      }
    });

    async function initialize() {
      try {
        const { error: initError } = await supabase.auth.initialize();
        if (initError) throw initError;
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (active) {
          sessionRef.current = data.session;
          setSession(data.session);
        }
      } catch (err) {
        console.error("Could not initialize sign-in", err);
        if (active) setError("Could not initialize sign-in. Please reload and try again.");
      } finally {
        if (active) setBusy(false);
      }
    }
    initialize();
    return () => {
      active = false;
      sessionRef.current = null;
      subscription.unsubscribe();
    };
  }, [supported]);

  async function signIn(provider) {
    setBusy(true);
    setError("");
    try {
      const { error: signInError } = await client.auth.signInWithOAuth({
        provider: provider.id,
        options: { redirectTo: new URL(".", window.location.href).href },
      });
      if (signInError) throw signInError;
    } catch (err) {
      console.error(`${provider.name} sign-in failed`, err);
      setError(`Could not start ${provider.name} sign-in. Please try again.`);
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const { error: signOutError } = await client.auth.signOut({ scope: "local" });
      if (signOutError) throw signOutError;
    } catch (err) {
      console.error("Sign-out failed", err);
      setError("Could not sign out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return { client, session, sessionRef, busy, error, signIn, signOut };
}
