import { createPortal, flushSync } from "react-dom";
import { createRoot, markReactRoot } from "../shared/react-root.js";
import { IconText } from "../shared/icon-text.jsx";
import { useQuery } from "@tanstack/react-query";
import { dailyVerseQuery, verseQueryClient } from "./daily-verse-query.js";

export { getDailyVerse, loadDailyVerse } from "./daily-verse-query.js";

const root = createRoot(document.getElementById("daily-verse"));
const noticesTarget = markReactRoot(document.getElementById("verse-notices"));

function DailyVerse({ date, verse: fallback, icon, iconTextParts }) {
  const query = useQuery(dailyVerseQuery(date), verseQueryClient);
  const verse = query.data || fallback;
  const status = query.data
    ? "From YouVersion"
    : query.isFetching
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

export function renderDailyVerse(props) {
  flushSync(() => root.render(<DailyVerse {...props} />));
}
