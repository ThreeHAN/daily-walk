import { flushSync } from "react-dom";
import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { appStore } from "../app-store.js";
import { IconText } from "../shared/icon-text.jsx";
import { skipToken, useQuery } from "@tanstack/react-query";
import { dailyVerseQuery, verseCacheReady, verseQueryClient } from "./daily-verse-query.js";

export { getDailyVerse, loadDailyVerse } from "./daily-verse-query.js";

export function DailyVerse({ children }) {
  const props = useStore(appStore, (state) => state.world.verse);
  const [cacheReady, setCacheReady] = useState(false);
  useEffect(() => {
    let active = true;
    verseCacheReady.then(() => { if (active) setCacheReady(true); });
    return () => { active = false; };
  }, []);
  const options = props
    ? dailyVerseQuery(props.date)
    : { queryKey: ["daily-verse-uninitialized"], queryFn: skipToken };
  const query = useQuery({ ...options, enabled: !!props && options.enabled && cacheReady }, verseQueryClient);
  const verse = props && (query.data || props.verse);
  const status = query.data
    ? "From YouVersion"
    : query.isFetching || (!cacheReady && options.enabled)
      ? "Loading YouVersion · Showing a local verse"
      : query.isError
        ? "YouVersion unavailable · Showing a local verse"
        : "YouVersion not configured · Showing a local verse";
  return (
    <>
      <div id="daily-verse">
        {props && <>
          <a className="vcard" id="vcard" href={verse.href} target="_blank" rel="noopener noreferrer"
            title="Open in the YouVersion Bible app">
            <div className="vh"><IconText text="📖 Verse of the day" icon={props.icon} iconTextParts={props.iconTextParts} /></div>
            <p id="vtx">“{verse.t}”</p>
            <b id="vref">— {verse.r}</b>
          </a>
          {query.isError && <button type="button" disabled={query.isFetching}
            onClick={() => query.refetch()}>Retry YouVersion</button>}
        </>}
      </div>
      {children}
      <footer className="verse-notices" id="verse-notices" aria-label="Bible source and copyright">
        {props && <>
          <p id="verse-source" role="status">{status}</p>
          {verse.attribution && <p id="verse-attribution">{verse.attribution}</p>}
        </>}
      </footer>
    </>
  );
}

export function renderDailyVerse(props) {
  flushSync(() => appStore.setState((state) => ({ world: { ...state.world, verse: props } })));
}
