import { parseIso8601Duration } from "./duration";

export class YouTubeApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "YouTubeApiError";
  }
}

function requireApiKey(): string {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new YouTubeApiError("YOUTUBE_API_KEY is not configured");
  return key;
}

export interface YouTubeSearchItem {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelName: string;
  publishedAt: string;
  thumbnailUrl: string;
}

export interface YouTubeSearchPage {
  items: YouTubeSearchItem[];
  nextPageToken?: string;
}

/** Wraps YouTube Data API v3 `search.list` for a single query/page. */
export async function searchVideos(
  query: string,
  options: { pageToken?: string; relevanceLanguage?: string; maxResults?: number } = {},
): Promise<YouTubeSearchPage> {
  const apiKey = requireApiKey();
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("q", query);
  url.searchParams.set("type", "video");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("safeSearch", "strict");
  url.searchParams.set("maxResults", String(options.maxResults ?? 25));
  url.searchParams.set("key", apiKey);
  if (options.pageToken) url.searchParams.set("pageToken", options.pageToken);
  if (options.relevanceLanguage) url.searchParams.set("relevanceLanguage", options.relevanceLanguage);

  const res = await fetch(url.toString());
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new YouTubeApiError(`YouTube search.list failed: ${text.slice(0, 300)}`, res.status);
  }

  const data = (await res.json()) as {
    nextPageToken?: string;
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        channelId?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
      };
    }>;
  };

  const items: YouTubeSearchItem[] = (data.items ?? [])
    .filter((item) => item.id?.videoId)
    .map((item) => ({
      videoId: item.id!.videoId!,
      title: item.snippet?.title ?? "",
      description: item.snippet?.description ?? "",
      channelId: item.snippet?.channelId ?? "",
      channelName: item.snippet?.channelTitle ?? "",
      publishedAt: item.snippet?.publishedAt ?? new Date(0).toISOString(),
      thumbnailUrl:
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        item.snippet?.thumbnails?.default?.url ??
        "",
    }));

  return { items, nextPageToken: data.nextPageToken };
}

export interface YouTubeVideoDetails {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelName: string;
  publishedAt: string;
  thumbnailUrl: string;
  durationSeconds: number;
  viewCount: number;
  hasCaptions: boolean;
  defaultAudioLanguage?: string;
  defaultLanguage?: string;
}

/** Wraps YouTube Data API v3 `videos.list`, batching in groups of 50 (the API's max). */
export async function getVideoDetails(videoIds: string[]): Promise<YouTubeVideoDetails[]> {
  const apiKey = requireApiKey();
  const results: YouTubeVideoDetails[] = [];

  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "snippet,contentDetails,statistics");
    url.searchParams.set("id", batch.join(","));
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString());
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new YouTubeApiError(`YouTube videos.list failed: ${text.slice(0, 300)}`, res.status);
    }

    const data = (await res.json()) as {
      items?: Array<{
        id?: string;
        snippet?: {
          title?: string;
          description?: string;
          channelId?: string;
          channelTitle?: string;
          publishedAt?: string;
          defaultAudioLanguage?: string;
          defaultLanguage?: string;
          thumbnails?: { high?: { url?: string }; medium?: { url?: string }; default?: { url?: string } };
        };
        contentDetails?: { duration?: string; caption?: string };
        statistics?: { viewCount?: string };
      }>;
    };

    for (const item of data.items ?? []) {
      if (!item.id) continue;
      results.push({
        videoId: item.id,
        title: item.snippet?.title ?? "",
        description: item.snippet?.description ?? "",
        channelId: item.snippet?.channelId ?? "",
        channelName: item.snippet?.channelTitle ?? "",
        publishedAt: item.snippet?.publishedAt ?? new Date(0).toISOString(),
        thumbnailUrl:
          item.snippet?.thumbnails?.high?.url ??
          item.snippet?.thumbnails?.medium?.url ??
          item.snippet?.thumbnails?.default?.url ??
          "",
        durationSeconds: parseIso8601Duration(item.contentDetails?.duration ?? "PT0S"),
        viewCount: Number(item.statistics?.viewCount ?? 0),
        hasCaptions: item.contentDetails?.caption === "true",
        defaultAudioLanguage: item.snippet?.defaultAudioLanguage,
        defaultLanguage: item.snippet?.defaultLanguage,
      });
    }
  }

  return results;
}
