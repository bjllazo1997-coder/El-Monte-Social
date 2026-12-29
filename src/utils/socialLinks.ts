import { SocialNetwork } from '../types';

export interface LinkDiagnosis {
  original: string;
  fixedUrl: string;
  detectedNetwork: SocialNetwork | null;
  targetNetwork?: SocialNetwork;
  isValid: boolean;
  canAutoFix: boolean;
  networkMismatch: boolean;
  issues: string[];
  changes: string[];
}

const NETWORK_BASE_URL: Record<SocialNetwork, string> = {
  youtube: 'https://www.youtube.com/',
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/',
  facebook: 'https://www.facebook.com/',
  x: 'https://x.com/',
  twitch: 'https://www.twitch.tv/',
  threads: 'https://www.threads.net/',
  linkedin: 'https://www.linkedin.com/',
  snapchat: 'https://www.snapchat.com/',
  pinterest: 'https://www.pinterest.com/',
  telegram: 'https://t.me/',
  whatsapp: 'https://whatsapp.com/channel/',
  discord: 'https://discord.gg/',
  reddit: 'https://www.reddit.com/',
  spotify: 'https://open.spotify.com/',
  kick: 'https://kick.com/',
};

const TRACKING_PARAMS = new Set([
  'si',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'feature',
  'pp',
  'ab_channel',
  'igsh',
  'igshid',
  'is_from_webapp',
  'sender_device',
  'fbclid',
  'mibextid',
  's',
  't',
  'ref',
  'ref_src',
  'trk',
  'context',
  'nd',
  'share_id',
]);

export function detectNetworkFromHostname(hostname: string): SocialNetwork | null {
  const host = hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'studio.youtube.com') {
    return 'youtube';
  }
  if (host === 'instagram.com' || host === 'instagr.am') {
    return 'instagram';
  }
  if (host === 'tiktok.com' || host === 'vm.tiktok.com' || host === 'vt.tiktok.com') {
    return 'tiktok';
  }
  if (host === 'facebook.com' || host === 'fb.watch' || host === 'fb.com') {
    return 'facebook';
  }
  if (host === 'x.com' || host === 'twitter.com' || host === 'mobile.twitter.com') {
    return 'x';
  }
  if (host === 'twitch.tv' || host === 'clips.twitch.tv') {
    return 'twitch';
  }
  if (host === 'threads.net' || host === 'threads.com') {
    return 'threads';
  }
  if (host === 'linkedin.com' || host === 'lnkd.in') {
    return 'linkedin';
  }
  if (host === 'snapchat.com' || host === 't.snapchat.com' || host === 'story.snapchat.com') {
    return 'snapchat';
  }
  if (host === 'pinterest.com' || host === 'pin.it' || host.endsWith('.pinterest.com')) {
    return 'pinterest';
  }
  if (host === 't.me' || host === 'telegram.me' || host === 'telegram.org') {
    return 'telegram';
  }
  if (host === 'whatsapp.com' || host === 'wa.me' || host === 'chat.whatsapp.com') {
    return 'whatsapp';
  }
  if (host === 'discord.gg' || host === 'discord.com' || host === 'discordapp.com') {
    return 'discord';
  }
  if (host === 'reddit.com' || host === 'redd.it' || host === 'old.reddit.com') {
    return 'reddit';
  }
  if (host === 'open.spotify.com' || host === 'spotify.com' || host === 'spoti.fi') {
    return 'spotify';
  }
  if (host === 'kick.com') {
    return 'kick';
  }
  return null;
}

function buildHandleUrl(handleRaw: string, network: SocialNetwork): string {
  const clean = handleRaw.trim().replace(/^@+/, '').replace(/\s+/g, '');
  switch (network) {
    case 'youtube':
      return `https://www.youtube.com/@${clean}`;
    case 'instagram':
      return `https://www.instagram.com/${clean}/`;
    case 'tiktok':
      return `https://www.tiktok.com/@${clean}`;
    case 'facebook':
      return `https://www.facebook.com/${clean}`;
    case 'x':
      return `https://x.com/${clean}`;
    case 'twitch':
      return `https://www.twitch.tv/${clean}`;
    case 'threads':
      return `https://www.threads.net/@${clean}`;
    case 'linkedin':
      return `https://www.linkedin.com/in/${clean}`;
    case 'snapchat':
      return `https://www.snapchat.com/add/${clean}`;
    case 'pinterest':
      return `https://www.pinterest.com/${clean}/`;
    case 'telegram':
      return `https://t.me/${clean}`;
    case 'whatsapp':
      return `https://whatsapp.com/channel/${clean}`;
    case 'discord':
      return `https://discord.gg/${clean}`;
    case 'reddit':
      return `https://www.reddit.com/r/${clean.replace(/^r\//i, '')}`;
    case 'spotify':
      return `https://open.spotify.com/artist/${clean}`;
    case 'kick':
      return `https://kick.com/${clean}`;
  }
}

export function diagnoseAndFixSocialLink(
  rawInput: string,
  expectedNetwork?: SocialNetwork,
): LinkDiagnosis {
  const issues: string[] = [];
  const changes: string[] = [];

  let working = rawInput.trim();
  if (!working) {
    return {
      original: rawInput,
      fixedUrl: '',
      detectedNetwork: null,
      targetNetwork: expectedNetwork,
      isValid: false,
      canAutoFix: false,
      networkMismatch: false,
      issues: ['Ingresa un enlace o @usuario de red social.'],
      changes: [],
    };
  }

  // Remove accidental surrounding quotes, brackets, spaces, or trailing punctuation
  const stripped = working
    .replace(/^["'<(\s]+|["'>)\s.,;!?]+$/g, '')
    .replace(/\s+/g, '');

  if (stripped !== working) {
    issues.push('Contiene espacios o símbolos sobrantes.');
    changes.push('Se limpiaron espacios y puntuación.');
    working = stripped;
  }

  // Check bare handle or simple username
  const looksLikeUrl =
    /^https?:\/\//i.test(working) ||
    /^(www\.|m\.)?[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(working);

  if (!looksLikeUrl) {
    const cleanHandle = working.replace(/^@+/, '');
    if (/^[a-zA-Z0-9._-]{2,60}$/.test(cleanHandle)) {
      if (expectedNetwork) {
        const fixedUrl = buildHandleUrl(cleanHandle, expectedNetwork);
        issues.push('Ingresaste solo un usuario en vez del enlace completo.');
        changes.push(`Se completó como enlace de ${NETWORK_BASE_URL[expectedNetwork]}.`);
        return {
          original: rawInput,
          fixedUrl,
          detectedNetwork: expectedNetwork,
          targetNetwork: expectedNetwork,
          isValid: true,
          canAutoFix: true,
          networkMismatch: false,
          issues,
          changes,
        };
      }
      return {
        original: rawInput,
        fixedUrl: working,
        detectedNetwork: null,
        isValid: false,
        canAutoFix: false,
        networkMismatch: false,
        issues: ['Falta el dominio de la red social (ej. youtube.com/@usuario).'],
        changes: [],
      };
    }

    return {
      original: rawInput,
      fixedUrl: working,
      detectedNetwork: null,
      targetNetwork: expectedNetwork,
      isValid: false,
      canAutoFix: false,
      networkMismatch: false,
      issues: ['El formato del enlace no es válido.'],
      changes: [],
    };
  }

  // Upgrade missing or insecure protocol
  if (!/^https?:\/\//i.test(working)) {
    working = `https://${working}`;
    issues.push('Falta el protocolo https:// al inicio.');
    changes.push('Se agregó https://.');
  } else if (/^http:\/\//i.test(working)) {
    working = working.replace(/^http:\/\//i, 'https://');
    issues.push('Usa http:// en lugar de https:// seguro.');
    changes.push('Se actualizó a https://.');
  }

  let parsed: URL;
  try {
    parsed = new URL(working);
  } catch {
    return {
      original: rawInput,
      fixedUrl: working,
      detectedNetwork: null,
      targetNetwork: expectedNetwork,
      isValid: false,
      canAutoFix: false,
      networkMismatch: false,
      issues: ['No se pudo interpretar la dirección web. Revisa la ortografía del enlace.'],
      changes: [],
    };
  }

  const hostLower = parsed.hostname.toLowerCase();
  const detectedNetwork = detectNetworkFromHostname(hostLower);

  // Normalize domains
  if (hostLower === 'youtu.be') {
    const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    if (videoId) {
      const next = new URL('https://www.youtube.com/watch');
      next.searchParams.set('v', videoId);
      const tParam = parsed.searchParams.get('t');
      if (tParam) next.searchParams.set('t', tParam);
      parsed = next;
      issues.push('Enlace corto youtu.be detectado.');
      changes.push('Se convirtió a formato estándar youtube.com/watch.');
    }
  } else if (hostLower === 'm.youtube.com' || hostLower === 'youtube.com') {
    parsed.hostname = 'www.youtube.com';
    issues.push('Subdominio móvil o sin www.');
    changes.push('Se normalizó a www.youtube.com.');
  } else if (hostLower === 'm.instagram.com' || hostLower === 'instagram.com') {
    parsed.hostname = 'www.instagram.com';
    issues.push('Dominio móvil o sin www.');
    changes.push('Se normalizó a www.instagram.com.');
  } else if (hostLower === 'm.facebook.com' || hostLower === 'facebook.com') {
    parsed.hostname = 'www.facebook.com';
    issues.push('Dominio móvil o sin www.');
    changes.push('Se normalizó a www.facebook.com.');
  } else if (hostLower === 'm.tiktok.com' || hostLower === 'tiktok.com') {
    parsed.hostname = 'www.tiktok.com';
    issues.push('Dominio móvil o sin www.');
    changes.push('Se normalizó a www.tiktok.com.');
  } else if (
    hostLower === 'twitter.com' ||
    hostLower === 'www.twitter.com' ||
    hostLower === 'mobile.twitter.com' ||
    hostLower === 'www.x.com'
  ) {
    parsed.hostname = 'x.com';
    issues.push('Dominio antiguo twitter.com o subdominio extra.');
    changes.push('Se actualizó a x.com.');
  } else if (hostLower === 'twitch.tv' || hostLower === 'm.twitch.tv') {
    parsed.hostname = 'www.twitch.tv';
    issues.push('Dominio móvil o sin www.');
    changes.push('Se normalizó a www.twitch.tv.');
  } else if (hostLower === 'threads.net' || hostLower === 'threads.com' || hostLower === 'www.threads.com') {
    parsed.hostname = 'www.threads.net';
    issues.push('Dominio sin www o alias de Threads.');
    changes.push('Se normalizó a www.threads.net.');
  } else if (hostLower === 'linkedin.com' || hostLower === 'm.linkedin.com') {
    parsed.hostname = 'www.linkedin.com';
    issues.push('Dominio móvil o sin www.');
    changes.push('Se normalizó a www.linkedin.com.');
  } else if (hostLower === 'snapchat.com') {
    parsed.hostname = 'www.snapchat.com';
    issues.push('Dominio sin www.');
    changes.push('Se normalizó a www.snapchat.com.');
  } else if (hostLower === 'pinterest.com' || hostLower === 'es.pinterest.com') {
    parsed.hostname = 'www.pinterest.com';
    issues.push('Subdominio regional de Pinterest.');
    changes.push('Se normalizó a www.pinterest.com.');
  } else if (hostLower === 'telegram.me' || hostLower === 'www.t.me') {
    parsed.hostname = 't.me';
    issues.push('Alias antiguo de Telegram.');
    changes.push('Se actualizó a t.me.');
  } else if (hostLower === 'old.reddit.com' || hostLower === 'reddit.com' || hostLower === 'm.reddit.com') {
    parsed.hostname = 'www.reddit.com';
    issues.push('Subdominio antiguo o móvil de Reddit.');
    changes.push('Se normalizó a www.reddit.com.');
  } else if (hostLower === 'www.kick.com') {
    parsed.hostname = 'kick.com';
    issues.push('Subdominio www innecesario en Kick.');
    changes.push('Se normalizó a kick.com.');
  } else if (hostLower === 'www.discord.gg') {
    parsed.hostname = 'discord.gg';
    issues.push('Subdominio www innecesario en Discord.');
    changes.push('Se normalizó a discord.gg.');
  }

  // Collapse duplicate slashes inside pathname
  const cleanPath = parsed.pathname.replace(/\/{2,}/g, '/');
  if (cleanPath !== parsed.pathname) {
    parsed.pathname = cleanPath;
    issues.push('Barras duplicadas en la ruta.');
    changes.push('Se limpiaron barras repetidas.');
  }

  // Remove tracking params except YouTube timestamp when intentional
  const removedParams: string[] = [];
  for (const key of Array.from(parsed.searchParams.keys())) {
    const kLower = key.toLowerCase();
    const keepYoutubeVideo = parsed.hostname.includes('youtube.com') && kLower === 'v';
    const keepYoutubeList = parsed.hostname.includes('youtube.com') && kLower === 'list';
    if (!keepYoutubeVideo && !keepYoutubeList && TRACKING_PARAMS.has(kLower)) {
      removedParams.push(key);
      parsed.searchParams.delete(key);
    }
  }
  if (removedParams.length > 0) {
    issues.push(`Parámetros de rastreo innecesarios (${removedParams.slice(0, 3).join(', ')}).`);
    changes.push('Se quitaron parámetros de rastreo.');
  }

  // Normalize Instagram trailing slash for profiles/reels/posts
  if (
    parsed.hostname === 'www.instagram.com' &&
    parsed.pathname.length > 1 &&
    !parsed.pathname.endsWith('/')
  ) {
    parsed.pathname = `${parsed.pathname}/`;
    changes.push('Se agregó barra final estándar.');
  }

  const fixedUrl = parsed.toString();
  const networkMismatch = Boolean(
    expectedNetwork && detectedNetwork && detectedNetwork !== expectedNetwork,
  );

  if (networkMismatch) {
    issues.push('El enlace pertenece a otra red social distinta al servicio seleccionado.');
  }

  const canAutoFix = fixedUrl !== rawInput.trim() && changes.length > 0;

  return {
    original: rawInput,
    fixedUrl,
    detectedNetwork,
    targetNetwork: expectedNetwork,
    isValid: Boolean(detectedNetwork || (parsed.hostname.includes('.') && parsed.pathname.length >= 1)),
    canAutoFix,
    networkMismatch,
    issues,
    changes,
  };
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
