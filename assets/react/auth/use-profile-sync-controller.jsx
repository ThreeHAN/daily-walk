import { useEffect, useRef, useState } from "react";
import { linkProfile, newProfileId, storedProfileLink } from "./profile-link.js";
import { connectCloudProfile, listCloudProfiles, syncProfile } from "./profile-sync.js";

export function useProfileSyncController({
  client, session, sessionRef, startup, getLocalProfile, getSyncLocalProfile, getSyncTargets,
  replaceLocalProfile, backupCloudProfile, setBarSyncStatus,
}) {
  const [linkStatus, setLinkStatus] = useState("");
  const [linkError, setLinkError] = useState("");
  const [linkAttempt, setLinkAttempt] = useState(0);
  const [linkBusy, setLinkBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");
  const [syncError, setSyncError] = useState("");
  const [cloudProfiles, setCloudProfiles] = useState(null);
  const [selectedCloud, setSelectedCloud] = useState("");
  const runningRef = useRef(false);
  const autoSyncRef = useRef(null);
  const queuedSyncRef = useRef(false);
  const reconnectSyncRef = useRef(false);
  const linkStateRef = useRef({ busy: false, ready: false });
  const retryLinkOwnerRef = useRef(null);

  useEffect(() => {
    queuedSyncRef.current = false;
    reconnectSyncRef.current = false;
    retryLinkOwnerRef.current = null;
    setSyncStatus("");
    setSyncError("");
    setCloudProfiles(null);
    if (!session) setBarSyncStatus("");
  }, [session?.user?.id, setBarSyncStatus]);

  useEffect(() => {
    if (!client || !session || startup !== "ready") {
      setLinkStatus("");
      setLinkError("");
      setLinkBusy(false);
      setSyncStatus("");
      setSyncError("");
      setCloudProfiles(null);
      return;
    }
    let active = true;
    setLinkBusy(true);
    setLinkStatus("Linking the current profile...");
    setLinkError("");
    async function prepareLink() {
      const profile = getLocalProfile();
      const link = storedProfileLink(session, profile);
      if (link?.status === "linked") return profile.state.p.name || "Current profile";
      if (link?.status === "pending" && retryLinkOwnerRef.current !== session.user.id) {
        throw new Error("Profile linking needs an explicit retry.");
      }
      retryLinkOwnerRef.current = null;
      return linkProfile(client, session, getLocalProfile);
    }
    prepareLink().then((name) => {
      if (active) setLinkStatus(`Linked ${name} to this cloud account.`);
    }).catch((err) => {
      console.error("Could not link profile", err);
      if (active) {
        setLinkStatus("");
        setLinkError(err.message === "Local profiles changed. Reload before syncing."
          ? "Local profiles changed. Reload before linking."
          : err.message === "Linked cloud profile is missing"
            ? "The linked cloud profile is missing. Your local save is unchanged."
            : "Could not link the current profile. Your local save is unchanged.");
      }
    }).finally(() => {
      if (active) setLinkBusy(false);
    });
    return () => { active = false; };
  }, [client, session?.user?.id, getLocalProfile, linkAttempt, startup]);

  const linkReady = !!linkStatus || !!linkError;
  linkStateRef.current = { busy: linkBusy, ready: linkReady };
  useEffect(() => {
    if (!client || !session || startup !== "ready") return;
    let disposed = false;
    let scheduled = false;
    let onlineGeneration = 0;
    const pendingKey = "dailywalk_admin_max:profile-sync-pending:v1:" + encodeURIComponent(session.user.id);
    const current = () => !disposed && sessionRef.current?.user?.id === session.user.id
      && sessionRef.current?.access_token === session.access_token;
    function pendingStorageError(err) {
      console.error("Could not store pending profile sync", err);
      setSyncError("Changes are saved locally, but sync retry information could not be stored.");
    }
    function markPending(offline) {
      try {
        localStorage.setItem(pendingKey, JSON.stringify({ id: newProfileId(), offline }));
      } catch (err) {
        pendingStorageError(err);
      }
    }
    function drain() {
      if (disposed || scheduled || !queuedSyncRef.current) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        if (!disposed) run();
      });
    }
    async function run() {
      if (!current()) return;
      if (!navigator.onLine) {
        reconnectSyncRef.current ||= queuedSyncRef.current;
        queuedSyncRef.current = false;
        setBarSyncStatus("Offline · changes saved locally");
        setSyncStatus("Offline. Changes will sync after reconnecting.");
        return;
      }
      if (runningRef.current || linkStateRef.current.busy || !linkStateRef.current.ready) return;
      runningRef.current = true;
      queuedSyncRef.current = false;
      setSyncBusy(true);
      setBarSyncStatus("Syncing…");
      const attemptGeneration = onlineGeneration;
      let pendingAtStart;
      let failed = false;
      let message = "";
      try {
        pendingAtStart = localStorage.getItem(pendingKey);
        const targets = getSyncTargets(session.user.id);
        for (const id of targets) {
          if (!current()) return;
          try {
            await syncProfile(client, session, () => getSyncLocalProfile(id),
              replaceLocalProfile, backupCloudProfile, current);
            if (!current()) return;
            if (id === targets[0]) {
              const profile = getSyncLocalProfile(id);
              setLinkError("");
              setLinkStatus(`Linked ${profile.state.p.name || "Current profile"} to this cloud account.`);
            }
          } catch (err) {
            if (!current()) return;
            console.error("Could not sync profile", err);
            failed = true;
            message = err.message === "Local profiles changed. Reload before syncing."
              ? err.message
              : "Could not sync a profile. Changes remain local; use Sync now to retry.";
          }
        }
        if (!current()) return;
        if (pendingAtStart !== null && localStorage.getItem(pendingKey) === pendingAtStart) {
          if (failed) {
            const pending = JSON.parse(pendingAtStart);
            localStorage.setItem(pendingKey, JSON.stringify({ ...pending, offline: !navigator.onLine }));
          } else {
            localStorage.removeItem(pendingKey);
          }
        }
        setSyncError(failed ? message : "");
        reconnectSyncRef.current = failed;
        if (failed && navigator.onLine && onlineGeneration !== attemptGeneration) {
          reconnectSyncRef.current = false;
          queuedSyncRef.current = true;
        }
        const offline = !navigator.onLine;
        setSyncStatus(offline ? "Offline. Changes will sync after reconnecting."
          : failed ? "" : queuedSyncRef.current ? "Changes are waiting to sync." : "Profiles are synced.");
        setBarSyncStatus(offline ? "Offline · changes saved locally"
          : failed ? "Sync error · retry needed" : queuedSyncRef.current ? "Changes pending · syncing" : "Synced ✓");
      } catch (err) {
        if (!current()) return;
        console.error("Could not start profile sync", err);
        failed = true;
        reconnectSyncRef.current = true;
        if (pendingAtStart != null) {
          try {
            if (localStorage.getItem(pendingKey) === pendingAtStart) {
              const pending = JSON.parse(pendingAtStart);
              localStorage.setItem(pendingKey, JSON.stringify({ ...pending, offline: !navigator.onLine }));
            }
          } catch (storageError) {
            pendingStorageError(storageError);
          }
        }
        if (navigator.onLine && onlineGeneration !== attemptGeneration) {
          reconnectSyncRef.current = false;
          queuedSyncRef.current = true;
        }
        setSyncError("Could not sync profiles. Changes remain local; use Sync now to retry.");
        setBarSyncStatus("Sync error · retry needed");
      } finally {
        runningRef.current = false;
        if (!disposed) setSyncBusy(false);
        autoSyncRef.current?.drain();
      }
    }
    function onOffline() {
      try {
        const saved = localStorage.getItem(pendingKey);
        if (saved !== null) {
          const pending = JSON.parse(saved);
          if (!pending || typeof pending.id !== "string" || typeof pending.offline !== "boolean") {
            throw new Error("Pending sync metadata is invalid.");
          }
          if (!pending.offline) localStorage.setItem(pendingKey, JSON.stringify({ ...pending, offline: true }));
        }
      } catch (err) {
        pendingStorageError(err);
      }
      setBarSyncStatus("Offline · changes saved locally");
      setSyncStatus("Offline. Changes will sync after reconnecting.");
    }
    function onSaved() {
      setBarSyncStatus(navigator.onLine ? "Changes pending · syncing" : "Offline · changes saved locally");
      markPending(!navigator.onLine);
      queuedSyncRef.current = true;
      drain();
    }
    function onOnline() {
      onlineGeneration += 1;
      if (reconnectSyncRef.current) {
        reconnectSyncRef.current = false;
        queuedSyncRef.current = true;
      }
      drain();
    }
    autoSyncRef.current = { drain };
    window.addEventListener("dailywalk:profile-saved", onSaved);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    try {
      const saved = localStorage.getItem(pendingKey);
      if (saved !== null) {
        const pending = JSON.parse(saved);
        if (!pending || typeof pending.id !== "string" || typeof pending.offline !== "boolean") {
          throw new Error("Pending sync metadata is invalid.");
        }
        reconnectSyncRef.current = true;
        if (pending.offline && navigator.onLine) {
          queuedSyncRef.current = true;
          setBarSyncStatus("Changes pending · syncing");
        } else if (!navigator.onLine) {
          setBarSyncStatus("Offline · changes saved locally");
          setSyncStatus("Offline. Changes will sync after reconnecting.");
        } else {
          setBarSyncStatus("Sync pending · action needed");
          setSyncStatus("Changes are saved locally. Use Sync now to retry.");
        }
        drain();
      }
    } catch (err) {
      pendingStorageError(err);
    }
    return () => {
      disposed = true;
      if (autoSyncRef.current?.drain === drain) autoSyncRef.current = null;
      window.removeEventListener("dailywalk:profile-saved", onSaved);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [client, session?.user?.id, session?.access_token, startup,
    getSyncLocalProfile, getSyncTargets, replaceLocalProfile, backupCloudProfile, setBarSyncStatus]);

  useEffect(() => {
    if (!linkBusy && linkReady) autoSyncRef.current?.drain();
  }, [linkBusy, linkReady]);

  async function sync() {
    if (runningRef.current) return;
    runningRef.current = true;
    setSyncBusy(true);
    setSyncError("");
    setSyncStatus("");
    setBarSyncStatus("Syncing…");
    try {
      const pendingKey = "dailywalk_admin_max:profile-sync-pending:v1:" + encodeURIComponent(session.user.id);
      const pendingAtStart = localStorage.getItem(pendingKey);
      const current = () => sessionRef.current?.user?.id === session.user.id
        && sessionRef.current?.access_token === session.access_token;
      const targets = getSyncTargets(session.user.id);
      const id = targets[0];
      const result = await syncProfile(client, session, () => getSyncLocalProfile(id), replaceLocalProfile, backupCloudProfile, current);
      setSyncStatus(result.message || "");
      if (!queuedSyncRef.current && targets.length === 1 && targets[0] === id
          && result.message !== "Profile uploaded, but newer local changes still need syncing."
          && localStorage.getItem(pendingKey) === pendingAtStart) {
        if (pendingAtStart !== null) localStorage.removeItem(pendingKey);
        reconnectSyncRef.current = false;
      }
      setBarSyncStatus(queuedSyncRef.current ? "Changes pending · syncing"
          : localStorage.getItem(pendingKey) !== null ||
            result.message === "Profile uploaded, but newer local changes still need syncing."
            ? "Changes pending · action needed" : "Synced ✓");
    } catch (err) {
      console.error("Could not sync profile", err);
      setSyncError(err.message === "Local profiles changed. Reload before syncing."
        ? err.message
        : "Could not sync this profile. Local data was kept; retry.");
      setBarSyncStatus("Sync error · retry needed");
    } finally {
      runningRef.current = false;
      setSyncBusy(false);
      autoSyncRef.current?.drain();
    }
  }

  async function chooseCloudProfile() {
    if (runningRef.current) return;
    runningRef.current = true;
    setSyncBusy(true);
    setSyncError("");
    try {
      const profiles = await listCloudProfiles(client, session);
      if (sessionRef.current?.user?.id !== session.user.id) throw new Error("The signed-in account changed.");
      setCloudProfiles(profiles);
      setSelectedCloud(profiles[0]?.id || "");
    } catch (err) {
      console.error("Could not list cloud profiles", err);
      setSyncError("Could not load cloud profiles. Retry when online.");
    } finally {
      runningRef.current = false;
      setSyncBusy(false);
      autoSyncRef.current?.drain();
    }
  }

  async function connectProfile() {
    if (runningRef.current) return;
    runningRef.current = true;
    setSyncBusy(true);
    setSyncError("");
    setSyncStatus("");
    try {
      const current = () => sessionRef.current?.user?.id === session.user.id
        && sessionRef.current?.access_token === session.access_token;
      const local = getSyncLocalProfile();
      await connectCloudProfile(client, session, getSyncLocalProfile, replaceLocalProfile, selectedCloud, current);
      setCloudProfiles(null);
      setLinkError("");
      setLinkStatus("Linked the current profile to this cloud account.");
      const result = await syncProfile(client, session, () => getSyncLocalProfile(local.id), replaceLocalProfile, backupCloudProfile, current);
      setSyncStatus(result.message || "");
      setBarSyncStatus("Profile checked ✓");
    } catch (err) {
      console.error("Could not connect cloud profile", err);
      setSyncError("Could not connect this cloud profile. Local data was kept; retry.");
      setBarSyncStatus("Sync error · retry needed");
    } finally {
      runningRef.current = false;
      setSyncBusy(false);
      autoSyncRef.current?.drain();
    }
  }

  function retryLink() {
    retryLinkOwnerRef.current = session.user.id;
    setLinkAttempt((attempt) => attempt + 1);
  }

  return {
    linkStatus, linkError, linkBusy, syncBusy, syncStatus, syncError,
    cloudProfiles, selectedCloud, setSelectedCloud, sync, chooseCloudProfile, connectProfile, retryLink,
  };
}
