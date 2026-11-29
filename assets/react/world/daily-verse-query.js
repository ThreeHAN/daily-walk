import { QueryCache, QueryClient } from "@tanstack/react-query";
import { persistQueryClientRestore, persistQueryClientSubscribe } from "@tanstack/query-persist-client-core";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { ApiClient, BibleClient } from "@youversion/platform-core";

const appKey = window.DailyWalkYouVersionAppKey ?? import.meta.env.VITE_YOUVERSION_APP_KEY;
const bibleId = 111;
const bible = appKey ? new BibleClient(new ApiClient({ appKey, timeout: 10000 })) : null;
const cacheMaxAge = 24 * 60 * 60 * 1000;

export const verseQueryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: cacheMaxAge } },
  queryCache: new QueryCache({
    onError: (error) => console.error("Could not load YouVersion verse of the day", error),
  }),
});

function isVerseData(data) {
  return ["t", "r", "attribution", "href"].every((field) =>
    typeof data?.[field] === "string" && data[field].trim()) &&
    data.href.startsWith("https://www.bible.com/bible/111/") && data.href.endsWith(".NIV");
}

let storage;
try {
  storage = window.sessionStorage;
} catch (error) {
  console.warn("Daily verse session storage is unavailable; using memory cache only", error);
}

const persister = createAsyncStoragePersister({
  storage,
  key: "dailywalk:youversion-daily-verse:v1",
  throttleTime: 0,
  deserialize: (raw) => {
    const cached = JSON.parse(raw);
    if (!Array.isArray(cached?.clientState?.queries) ||
        cached.clientState.queries.some((query) =>
          !Array.isArray(query.queryKey) || query.queryKey[0] !== "youversion-daily-verse" ||
          query.queryKey[1] !== bibleId || typeof query.queryKey[2] !== "string" ||
          query.state?.status !== "success" || !isVerseData(query.state.data))) {
      throw new Error("Invalid daily verse session cache");
    }
    return cached;
  },
  retry: ({ error }) => {
    console.warn("Could not save daily verse session cache; using memory cache only", error);
    return undefined;
  },
});
const persistOptions = {
  queryClient: verseQueryClient,
  persister,
  maxAge: cacheMaxAge,
  buster: "youversion-niv-v1",
  dehydrateOptions: {
    shouldDehydrateQuery: (query) => query.queryKey[0] === "youversion-daily-verse" &&
      query.state.status === "success" && isVerseData(query.state.data),
    shouldDehydrateMutation: () => false,
  },
};

// The React card and classic-script greeting share this page-lifetime cache.
export const verseCacheReady = bible
  ? persistQueryClientRestore(persistOptions)
    .catch((error) => console.warn("Could not restore daily verse session cache; fetching a fresh verse", error))
    .then(() => persistQueryClientSubscribe(persistOptions))
  : Promise.resolve();

export function dailyVerseQuery(date) {
  return {
    queryKey: ["youversion-daily-verse", bibleId, date],
    enabled: Boolean(bible),
    staleTime: Infinity,
    gcTime: cacheMaxAge,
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
  await verseCacheReady;
  try {
    return await verseQueryClient.fetchQuery(dailyVerseQuery(date));
  } catch {
    // The query cache reports failures; the card labels the local fallback.
    return fallback;
  }
}
