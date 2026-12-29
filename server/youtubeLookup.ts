export interface YouTubeLookupResult {
  kind: 'channel' | 'video';
  id: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  publishedAt?: string;
  subscribers?: number | null;
  subscribersHidden?: boolean;
  totalViews?: number;
  videoCount?: number;
  views?: number;
  likes?: number;
  comments?: number;
}

type ParsedQuery =
  | { type: 'video'; value: string }
  | { type: 'channelId'; value: string }
  | { type: 'handle'; value: string }
  | { type: 'username'; value: string };

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;
const HANDLE_RE = /^@?[A-Za-z0-9._-]{2,40}$/;

export function parseYouTubeQuery(rawInput: string): ParsedQuery | null {
  const input = rawInput.trim();
  if (!input || input.length > 300) return null;

  if (VIDEO_ID_RE.test(input)) {
    return { type: 'video', value: input };
  }
  if (CHANNEL_ID_RE.test(input)) {
    return { type: 'channelId', value: input };
  }

  const withProtocol = /^https?:\/\//i.test(input)
    ? input
    : /^(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(input)
      ? `https://${input}`
      : null;

  if (withProtocol) {
    try {
      const parsed = new URL(withProtocol);
      const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');
      if (host === 'youtu.be') {
        const seg = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
        if (VIDEO_ID_RE.test(seg)) return { type: 'video', value: seg };
        return null;
      }
      if (host === 'youtube.com') {
        const vParam = parsed.searchParams.get('v') ?? '';
        if (VIDEO_ID_RE.test(vParam)) return { type: 'video', value: vParam };

        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') {
          if (parts[1] && VIDEO_ID_RE.test(parts[1])) {
            return { type: 'video', value: parts[1] };
          }
        }
        if (parts[0] === 'channel' && parts[1] && CHANNEL_ID_RE.test(parts[1])) {
          return { type: 'channelId', value: parts[1] };
        }
        if (parts[0]?.startsWith('@') && HANDLE_RE.test(parts[0])) {
          return { type: 'handle', value: parts[0].replace(/^@/, '') };
        }
        if (parts[0] === 'user' && parts[1] && HANDLE_RE.test(parts[1])) {
          return { type: 'username', value: parts[1] };
        }
        if (parts[0] === 'c' && parts[1] && HANDLE_RE.test(parts[1])) {
          return { type: 'handle', value: parts[1] };
        }
      }
    } catch {
      return null;
    }
    return null;
  }

  if (HANDLE_RE.test(input)) {
    return { type: 'handle', value: input.replace(/^@/, '') };
  }

  return null;
}

function toSafeNumber(val: unknown): number | undefined {
  if (typeof val !== 'string' && typeof val !== 'number') return undefined;
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}

export async function lookupPublicYouTube(
  rawQuery: string,
  apiKey: string,
): Promise<{ status: number; data?: YouTubeLookupResult; error?: string }> {
  const parsed = parseYouTubeQuery(rawQuery);
  if (!parsed) {
    return {
      status: 400,
      error:
        'Ingresa un @usuario, enlace de canal, ID de canal (UC...) o enlace de video/Short de YouTube válido.',
    };
  }

  const base = 'https://www.googleapis.com/youtube/v3';
  const endpoint = new URL(
    parsed.type === 'video' ? `${base}/videos` : `${base}/channels`,
  );
  endpoint.searchParams.set('part', 'snippet,statistics');
  endpoint.searchParams.set('key', apiKey);

  if (parsed.type === 'video') {
    endpoint.searchParams.set('id', parsed.value);
  } else if (parsed.type === 'channelId') {
    endpoint.searchParams.set('id', parsed.value);
  } else if (parsed.type === 'handle') {
    endpoint.searchParams.set('forHandle', `@${parsed.value}`);
  } else {
    endpoint.searchParams.set('forUsername', parsed.value);
  }

  const response = await fetch(endpoint.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    if (response.status === 400 || response.status === 403) {
      return {
        status: response.status,
        error:
          'YouTube Data API v3 rechazó la solicitud. Verifica que YOUTUBE_API_KEY sea válida y tenga habilitada YouTube Data API v3 en Google Cloud.',
      };
    }
    if (response.status === 429) {
      return {
        status: 429,
        error: 'Se alcanzó el límite temporal de cuota de YouTube Data API v3.',
      };
    }
    return {
      status: 502,
      error: 'No se pudo consultar YouTube Data API v3 en este momento.',
    };
  }

  const payload = (await response.json()) as {
    items?: Array<{
      id?: string;
      snippet?: {
        title?: string;
        publishedAt?: string;
        customUrl?: string;
        thumbnails?: {
          medium?: { url?: string };
          default?: { url?: string };
        };
      };
      statistics?: {
        subscriberCount?: string;
        hiddenSubscriberCount?: boolean;
        viewCount?: string;
        videoCount?: string;
        likeCount?: string;
        commentCount?: string;
      };
    }>;
  };

  const item = payload.items?.[0];
  if (!item?.id) {
    return {
      status: 404,
      error: 'No encontramos un canal o video público de YouTube con ese enlace o usuario.',
    };
  }

  const snippet = item.snippet ?? {};
  const stats = item.statistics ?? {};
  const thumb = snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url;
  const safeThumb =
    typeof thumb === 'string' && /^https:\/\//i.test(thumb) ? thumb : undefined;

  if (parsed.type === 'video') {
    return {
      status: 200,
      data: {
        kind: 'video',
        id: item.id,
        title: snippet.title || 'Video de YouTube',
        url: `https://www.youtube.com/watch?v=${encodeURIComponent(item.id)}`,
        thumbnailUrl: safeThumb,
        publishedAt: snippet.publishedAt,
        views: toSafeNumber(stats.viewCount),
        likes: toSafeNumber(stats.likeCount),
        comments: toSafeNumber(stats.commentCount),
      },
    };
  }

  const customHandle =
    typeof snippet.customUrl === 'string' && snippet.customUrl.trim()
      ? snippet.customUrl.trim()
      : null;

  return {
    status: 200,
    data: {
      kind: 'channel',
      id: item.id,
      title: snippet.title || 'Canal de YouTube',
      url: customHandle
        ? `https://www.youtube.com/${customHandle.startsWith('@') ? customHandle : `@${customHandle}`}`
        : `https://www.youtube.com/channel/${encodeURIComponent(item.id)}`,
      thumbnailUrl: safeThumb,
      publishedAt: snippet.publishedAt,
      subscribersHidden: Boolean(stats.hiddenSubscriberCount),
      subscribers: stats.hiddenSubscriberCount ? null : (toSafeNumber(stats.subscriberCount) ?? null),
      totalViews: toSafeNumber(stats.viewCount),
      videoCount: toSafeNumber(stats.videoCount),
    },
  };
}
