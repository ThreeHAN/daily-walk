import { createPortal, flushSync } from "react-dom";
import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { useQuery } from "@tanstack/react-query";
import { dailyVerseQuery, verseCacheReady, verseQueryClient } from "./daily-verse-query.js";

export { getDailyVerse, loadDailyVerse } from "./daily-verse-query.js";

function DailyVerseCard({ date, verse: fallback, icon, iconTextParts, noticesTarget }) {
  const [cacheReady, setCacheReady] = useState(false);
  useEffect(() => {
    let active = true;
    verseCacheReady.then(() => { if (active) setCacheReady(true); });
    return () => { active = false; };
  }, []);
  const options = dailyVerseQuery(date);
  const query = useQuery({ ...options, enabled: options.enabled && cacheReady }, verseQueryClient);
  const verse = query.data || fallback;
  const status = query.data
    ? "From YouVersion"
    : query.isFetching || (!cacheReady && options.enabled)
      ? "Loading YouVersion · Showing a local verse"
      : query.isError
        ? "YouVersion unavailable · Showing a local verse"
        : "YouVersion not configured · Showing a local verse";
  return (
    <>
      <a className="vcard" id="vcard" href={verse.href} target="_blank" rel="noopener noreferrer"
        title="Open in the YouVersion Bible app">
        <div className="vh"><IconText text="📖 Verse of the day" icon={icon} iconTextParts={iconTextParts} /></div>
        <p id="vtx">“{verse.t}”</p>
        <b id="vref">— {verse.r}</b>
      </a>
      {createPortal(
        <>
          <p id="verse-source" role="status">{status}</p>
          {verse.attribution && <p id="verse-attribution">{verse.attribution}</p>}
        </>,
        noticesTarget,
      )}
      {query.isError && <button type="button" disabled={query.isFetching}
        onClick={() => query.refetch()}>Retry YouVersion</button>}
    </>
  );
}

export function DailyVerse({ children }) {
  const props = useStore(appStore, (state) => state.world.verse);
  const [noticesTarget, setNoticesTarget] = useState(null);
  return (
    <>
      <div id="daily-verse">{props && noticesTarget && <DailyVerseCard {...props} noticesTarget={noticesTarget} />}</div>
      {children}
      <footer ref={setNoticesTarget} className="verse-notices" id="verse-notices"
        aria-label="Bible source and copyright" />
    </>
  );
}

export function renderDailyVerse(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, verse: props } })));
}
