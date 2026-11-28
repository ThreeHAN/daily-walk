import { QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiClient, BibleClient } from "@youversion/platform-core";

const appKey = window.DailyWalkYouVersionAppKey ?? import.meta.env.VITE_YOUVERSION_APP_KEY;
const bibleId = 111;
const bible = appKey ? new BibleClient(new ApiClient({ appKey, timeout: 10000 })) : null;

export const verseQueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => console.error("Could not load YouVersion verse of the day", error),
  }),
});

export function dailyVerseQuery(date) {
  return {
    queryKey: ["youversion-daily-verse", bibleId, date],
    enabled: Boolean(bible),
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      if (!bible) throw new Error("YouVersion app key is not configured");
      const [year, month, day] = date.split("-").map(Number);
      const dayOfYear = (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000 + 1;
      const selection = await bible.getVOTD(dayOfYear);
      if (selection.day !== dayOfYear || !selection.passage_id)
        throw new Error("YouVersion returned an invalid daily selection");
      const [passage, version] = await Promise.all([
        bible.getPassage(bibleId, selection.passage_id, "text"),
        bible.getVersion(bibleId),
      ]);
      const attribution = version.copyright?.trim() || version.promotional_content?.trim();
      if (!passage.content?.trim() || !passage.reference?.trim() || !attribution ||
          version.id !== bibleId)
        throw new Error("YouVersion returned incomplete NIV text or attribution");
      return {
        t: passage.content.trim(),
        r: passage.reference.trim() + " (NIV)",
        attribution,
        href: `https://www.bible.com/bible/${bibleId}/${encodeURIComponent(selection.passage_id)}.NIV`,
      };
    },
  };
}

export function getDailyVerse(date, fallback) {
  return verseQueryClient.getQueryData(dailyVerseQuery(date).queryKey) || fallback;
}

export async function loadDailyVerse(date, fallback) {
  if (!bible) return fallback;
  try {
    return await verseQueryClient.fetchQuery(dailyVerseQuery(date));
  } catch {
    // The query cache reports failures; the card labels the local fallback.
    return fallback;
  }
}
