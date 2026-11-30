import { useEffect, useRef, useState } from "react";
import { listCloudProfiles, readCloud } from "./profile-sync.js";

const onboardingKey = "dailywalk_admin_max:onboarding:v1";

export function useStartupFlow({
  busy, client, session, sessionRef, needsOnboarding, appearanceDefaults, appearanceOptions,
  habitDefaults, habitGroups, hasCurrentLink, finishStartup, openCloudProfile,
}) {
  const [startup, setStartup] = useState("checking");
  const [startupProfiles, setStartupProfiles] = useState([]);
  const [startupSelected, setStartupSelected] = useState("");
  const [startupError, setStartupError] = useState("");
  const [startupAttempt, setStartupAttempt] = useState(0);
  const onboardingRef = useRef(null);
  const onboardingCheckedRef = useRef(false);
  const [appearance, setAppearance] = useState(appearanceDefaults);
  const [name, setName] = useState("");
  const [habits, setHabits] = useState(habitDefaults);
  const [customHabitGroups, setCustomHabitGroups] = useState([]);
  const [removedDefaultHabitGroups, setRemovedDefaultHabitGroups] = useState([]);

  function updateOnboarding(step, nextAppearance = appearance, nextHabits = habits,
    nextGroups = customHabitGroups, nextRemovedGroups = removedDefaultHabitGroups, nextName = name) {
    try {
      const draft = { step, name: nextName, appearance: nextAppearance, habits: nextHabits,
        customHabitGroups: nextGroups, removedDefaultHabitGroups: nextRemovedGroups };
      sessionStorage.setItem(onboardingKey, JSON.stringify(draft));
      onboardingRef.current = draft;
      setAppearance(nextAppearance);
      setName(nextName);
      setHabits(nextHabits);
      setCustomHabitGroups(nextGroups);
      setRemovedDefaultHabitGroups(nextRemovedGroups);
      setStartupError("");
      setStartup(step);
      return true;
    } catch (err) {
      console.error("Could not save onboarding progress", err);
      setStartupError("Could not save your setup. Check browser storage and try again.");
      return false;
    }
  }

  function finishOnboarding() {
    if (!onboardingRef.current) return;
    onboardingRef.current = null;
    try {
      sessionStorage.removeItem(onboardingKey);
    } catch (err) {
      console.error("Could not clear completed onboarding progress", err);
    }
  }

  useEffect(() => {
    if (busy || startup === "ready" || !["checking", "choice"].includes(startup)) return;
    if (needsOnboarding && !onboardingCheckedRef.current) {
      try {
        const raw = sessionStorage.getItem(onboardingKey);
        const draft = raw === null ? null : JSON.parse(raw);
        if (draft && (!["welcome", "avatar", "habits", "choice"].includes(draft.step) ||
            !draft.appearance || typeof draft.appearance !== "object" || Array.isArray(draft.appearance) ||
            Object.keys(draft.appearance).length !== Object.keys(appearanceDefaults).length ||
            Object.keys(appearanceDefaults).some((key) =>
              draft.appearance[key] !== appearanceDefaults[key] &&
              !appearanceOptions[key].some(([value]) => value === draft.appearance[key])))) {
          throw new Error("Invalid onboarding progress.");
        }
        const draftHabits = draft?.habits === undefined ? habitDefaults : draft.habits;
        const draftName = draft?.name === undefined ? "" : draft.name;
        if (typeof draftName !== "string" || draftName.length > 20) {
          throw new Error("Invalid onboarding name.");
        }
        const draftGroups = draft?.customHabitGroups === undefined ? [] : draft.customHabitGroups;
        const draftRemovedGroups = draft?.removedDefaultHabitGroups === undefined ? [] : draft.removedDefaultHabitGroups;
        if (!Array.isArray(draftGroups) || draftGroups.some((group) => !group ||
            typeof group.id !== "string" || !/^g\d+$/.test(group.id) ||
            typeof group.n !== "string" || !group.n.trim() || group.n.length > 40 ||
            group.e !== "star" || group.c !== "#b8863b") ||
            new Set(draftGroups.map((group) => group.id)).size !== draftGroups.length) {
          throw new Error("Invalid onboarding groups.");
        }
        if (!Array.isArray(draftRemovedGroups) ||
            draftRemovedGroups.some((id) => !habitGroups.some((group) => group.id === id)) ||
            new Set(draftRemovedGroups).size !== draftRemovedGroups.length ||
            draftRemovedGroups.length === habitGroups.length && !draftGroups.length) {
          throw new Error("Invalid removed onboarding groups.");
        }
        const availableGroups = [...habitGroups.filter((group) => !draftRemovedGroups.includes(group.id)), ...draftGroups];
        const defaultIds = new Set(habitDefaults.map((task) => task.id));
        if (!Array.isArray(draftHabits) ||
            new Set(draftHabits.map((task) => task?.id)).size !== draftHabits.length ||
            draftHabits.some((task) => !task || typeof task !== "object" || Array.isArray(task) ||
              typeof task.id !== "string" || (!defaultIds.has(task.id) && !/^c\d+$/.test(task.id)) ||
              typeof task.t !== "string" || !task.t.trim() || task.t.length > 40 ||
              (task.s !== undefined && (typeof task.s !== "string" || task.s.length > 50)) ||
              !availableGroups.some((group) => group.id === task.g) ||
              (task.ic !== undefined && typeof task.ic !== "string") ||
              (task.tip !== undefined && typeof task.tip !== "string") ||
              (task.editedDuringSetup !== undefined && typeof task.editedDuringSetup !== "boolean") ||
              (task.m !== undefined && (!Array.isArray(task.m) || task.m.length !== 2 ||
                task.m.some((time) => typeof time !== "number" || !Number.isFinite(time)))))) {
          throw new Error("Invalid onboarding habits.");
        }
        onboardingCheckedRef.current = true;
        if (draft || !session) {
          const currentDraft = draft
            ? { ...draft, step: !draftName.trim() && ["habits", "choice"].includes(draft.step) ? "avatar" : draft.step,
              name: draftName, habits: draftHabits, customHabitGroups: draftGroups, removedDefaultHabitGroups: draftRemovedGroups }
            : { step: "welcome", name: draftName, appearance: appearanceDefaults, habits: draftHabits,
              customHabitGroups: draftGroups, removedDefaultHabitGroups: draftRemovedGroups };
          onboardingRef.current = currentDraft;
          setAppearance(currentDraft.appearance);
          setName(currentDraft.name);
          setHabits(currentDraft.habits);
          setCustomHabitGroups(currentDraft.customHabitGroups);
          setRemovedDefaultHabitGroups(currentDraft.removedDefaultHabitGroups);
          setStartup(currentDraft.step);
          return;
        }
      } catch (err) {
        console.error("Could not load onboarding progress", err);
        setStartupError("Could not load your setup. Check browser storage and retry.");
        setStartup("setup-error");
        return;
      }
    }
    if (!session) {
      setStartup("choice");
      return;
    }
    if (!client) return;
    let active = true;
    const current = () => active && sessionRef.current?.user?.id === session.user.id
      && sessionRef.current?.access_token === session.access_token;
    async function prepare() {
      try {
        if (hasCurrentLink(session.user.id)) {
          finishStartup();
          if (current()) setStartup("ready");
          return;
        }
        const profiles = await listCloudProfiles(client, session);
        if (!current()) return;
        if (profiles.length === 1) {
          const remote = await readCloud(client, session, profiles[0].id);
          if (!current()) return;
          openCloudProfile(session.user.id, profiles[0].id, remote, { skipSplash: !!onboardingRef.current });
          finishOnboarding();
          setStartup("ready");
        } else {
          setStartupProfiles(profiles);
          setStartupSelected(profiles[0]?.id || "");
          setStartup(profiles.length ? "profiles" : "empty");
        }
      } catch (err) {
        console.error("Could not load a cloud profile", err);
        if (current()) {
          setStartupError("Could not load your cloud profiles. Your local saves are unchanged.");
          setStartup("error");
        }
      }
    }
    prepare();
    return () => { active = false; };
  }, [busy, client, session?.user?.id, session?.access_token, startup, startupAttempt,
    hasCurrentLink, finishStartup, openCloudProfile, needsOnboarding, appearanceDefaults, appearanceOptions,
    habitDefaults, habitGroups]);

  async function useLocalProfile() {
    setStartupError("");
    try {
      if (session) {
        const { error: signOutError } = await client.auth.signOut({ scope: "local" });
        if (signOutError) throw signOutError;
      }
      finishStartup({
        appearance: onboardingRef.current?.appearance,
        name: onboardingRef.current?.name,
        habits: onboardingRef.current?.habits,
        customHabitGroups: onboardingRef.current?.customHabitGroups,
        removedDefaultHabitGroups: onboardingRef.current?.removedDefaultHabitGroups,
        skipSplash: !!onboardingRef.current,
      });
      finishOnboarding();
      setStartup("ready");
    } catch (err) {
      console.error("Could not start a local profile", err);
      setStartupError(err.message === "Local profiles changed. Reload before continuing."
        ? err.message : "Could not start locally. Check browser storage and try again.");
    }
  }

  async function selectStartupProfile() {
    setStartupError("");
    setStartup("opening");
    try {
      const current = () => sessionRef.current?.user?.id === session.user.id
        && sessionRef.current?.access_token === session.access_token;
      const remote = await readCloud(client, session, startupSelected);
      if (!current()) throw new Error("The signed-in account changed.");
      openCloudProfile(session.user.id, startupSelected, remote, { skipSplash: !!onboardingRef.current });
      finishOnboarding();
      setStartup("ready");
    } catch (err) {
      console.error("Could not open cloud profile", err);
      setStartupError("Could not open this cloud profile. Your local saves are unchanged.");
      setStartup("profiles");
    }
  }

  function createCloudProfile() {
    setStartupError("");
    try {
      openCloudProfile(session.user.id, null, null, {
        appearance: onboardingRef.current?.appearance,
        name: onboardingRef.current?.name,
        habits: onboardingRef.current?.habits,
        customHabitGroups: onboardingRef.current?.customHabitGroups,
        removedDefaultHabitGroups: onboardingRef.current?.removedDefaultHabitGroups,
        skipSplash: !!onboardingRef.current,
      });
      finishOnboarding();
      setStartup("ready");
    } catch (err) {
      console.error("Could not create a cloud profile", err);
      setStartupError("Could not create a profile. Check browser storage and try again.");
    }
  }

  function retryStartup() {
    setStartupError("");
    setStartup("checking");
    setStartupAttempt((attempt) => attempt + 1);
  }

  return {
    startup, startupProfiles, startupSelected, setStartupSelected, startupError, setStartupError,
    appearance, name, habits, customHabitGroups, removedDefaultHabitGroups,
    onboardingRef, updateOnboarding, useLocalProfile, selectStartupProfile, createCloudProfile, retryStartup,
  };
}
