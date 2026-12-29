import { SocialNetwork } from '../types';

interface NetworkIconProps {
  network: SocialNetwork;
  className?: string;
}

export function NetworkIcon({ network, className = 'w-4 h-4' }: NetworkIconProps) {
  switch (network) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.8 8.001a2.75 2.75 0 0 0-1.94-1.95C18.15 5.6 12 5.6 12 5.6s-6.15 0-7.86.45A2.75 2.75 0 0 0 2.2 8a28.6 28.6 0 0 0-.45 4 28.6 28.6 0 0 0 .45 4 2.75 2.75 0 0 0 1.94 1.95c1.71.45 7.86.45 7.86.45s6.15 0 7.86-.45a2.75 2.75 0 0 0 1.94-1.95 28.6 28.6 0 0 0 .45-4 28.6 28.6 0 0 0-.45-4ZM10 15.05V8.95L15.2 12 10 15.05Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.4" cy="6.6" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 1 1-1.82-2.48V9.75a5.69 5.69 0 1 0 4.91 5.65V9.02a7.3 7.3 0 0 0 4.26 1.36V7.3a4.28 4.28 0 0 1-3.2-1.48Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 21v-8.1h2.72l.41-3.16H13.5V7.72c0-.91.25-1.54 1.56-1.54h1.67V3.36a22.4 22.4 0 0 0-2.43-.12c-2.4 0-4.05 1.47-4.05 4.16v2.34H7.53v3.16h2.72V21h3.25Z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
    case 'twitch':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4.3 3 3 6.3v12.4h4.2V21h2.4l2.3-2.3h3.5L21 13.1V3H4.3Zm14.9 9.3-3.1 3.1h-4.6l-2.3 2.3v-2.3H6V4.8h13.2v7.5Zm-3.1-4.6v4.1h-1.8V7.7h1.8Zm-4.5 0v4.1H9.8V7.7h1.8Z" />
        </svg>
      );
    case 'threads':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M16.5 11.5c-.2-2.8-2-4.5-4.7-4.5-2.1 0-3.7 1.1-4.2 2.8" />
          <path d="M19.5 12c0 4.4-3.1 7.8-7.6 7.8-4.4 0-7.4-3.1-7.4-7.8s3-7.8 7.4-7.8c3.3 0 5.9 1.6 7 4.4" />
          <path d="M16.5 11.5c.3 3.2-1.4 5.1-3.9 5.1-1.9 0-3.1-1.1-3.1-2.5 0-1.6 1.4-2.6 3.5-2.6 2 0 4.4.8 5.2 2.4" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.94 8.95H3.56V20h3.38V8.95ZM5.25 3.6a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.1c0-3.04-1.62-4.46-3.79-4.46-1.75 0-2.53.96-2.97 1.63V8.95h-3.36c.04.93 0 11.05 0 11.05h3.36v-6.17c0-.33.02-.66.12-.9.26-.66.86-1.35 1.86-1.35 1.31 0 1.84 1.02 1.84 2.52V20h3.36l-.42-6.9Z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M12 3.5c-2.6 0-4.3 1.9-4.3 4.6v2.1l-1.5.7c-.4.2-.5.7-.1 1l1.2.8c-.4 1.2-1.4 2.4-2.8 3-.5.2-.4.9.1 1l1.8.4c.3.1.4.4.5.7.1.3.4.5.8.4.8-.1 1.6.1 2.4.7.5.4 1.2.6 1.9.6s1.4-.2 1.9-.6c.8-.6 1.6-.8 2.4-.7.4.1.7-.1.8-.4.1-.3.2-.6.5-.7l1.8-.4c.5-.1.6-.8.1-1-1.4-.6-2.4-1.8-2.8-3l1.2-.8c.4-.3.3-.8-.1-1l-1.5-.7V8.1c0-2.7-1.7-4.6-4.3-4.6Z" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.2 3C7.2 3 4.5 6.3 4.5 9.8c0 1.6.85 3.6 2.2 4.2.2.1.3.05.35-.15l.25-1.05c.03-.15 0-.25-.1-.4-.45-.55-.8-1.5-.8-2.4 0-2.3 1.75-4.5 4.7-4.5 2.55 0 4.35 1.75 4.35 4.25 0 2.85-1.45 4.85-3.3 4.85-1.05 0-1.8-.85-1.55-1.9.3-1.25.88-2.6.88-3.5 0-.8-.43-1.48-1.33-1.48-1.05 0-1.9 1.08-1.9 2.53 0 .92.32 1.55.32 1.55L7.3 19.6c-.28 1.2-.04 2.75.02 2.9.02.1.14.12.2.05.08-.1 1.15-1.42 1.52-2.72.1-.35.58-2.22.58-2.22.3.58 1.18 1.08 2.12 1.08 2.78 0 4.76-2.55 4.76-5.72C16.5 6.1 14.9 3 12.2 3Z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M20.66 4.62 3.3 11.3c-.74.29-.73 1.35.02 1.62l4.42 1.54 1.73 5.26c.22.66 1.06.84 1.53.32l2.43-2.67 4.67 3.43c.57.42 1.38.1 1.52-.59l2.7-14.23c.16-.83-.66-1.5-1.46-1.2Zm-3.17 3.55-7.66 6.84-.29 3.12-1.15-3.49 9.1-6.47Z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.3-4.2a8.5 8.5 0 1 1 15.7-4.5Z" />
          <path d="M9.4 9.1c.2-.4.5-.5.8-.5h.6c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c-.1.1-.1.3 0 .5.4.7 1.1 1.4 1.8 1.8.2.1.4.1.5 0l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.6c0 .3-.1.6-.5.8-.8.5-2.1.4-3.7-.4a10.2 10.2 0 0 1-3.4-3.4c-.8-1.6-.9-2.9-.4-3.7Z" />
        </svg>
      );
    case 'discord':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.54 5.34A16.5 16.5 0 0 0 15.5 4.1a.06.06 0 0 0-.06.03c-.17.31-.36.71-.5 1.03a15.3 15.3 0 0 0-4.55 0 10.6 10.6 0 0 0-.51-1.03.06.06 0 0 0-.06-.03 16.5 16.5 0 0 0-4.04 1.24.06.06 0 0 0-.03.02C3.18 9.21 2.48 12.97 2.83 16.68a.07.07 0 0 0 .03.05 16.6 16.6 0 0 0 4.95 2.5.06.06 0 0 0 .07-.02c.38-.52.72-1.07 1.01-1.65a.06.06 0 0 0-.03-.08 11 11 0 0 1-1.56-.74.06.06 0 0 1-.01-.1c.11-.08.21-.16.31-.24a.06.06 0 0 1 .06-.01c3.27 1.49 6.81 1.49 10.04 0a.06.06 0 0 1 .06.01c.1.08.2.16.31.24a.06.06 0 0 1-.01.1c-.5.29-1.02.54-1.56.74a.06.06 0 0 0-.03.08c.3.58.64 1.13 1.01 1.65a.06.06 0 0 0 .07.02 16.5 16.5 0 0 0 4.96-2.5.06.06 0 0 0 .03-.05c.41-4.29-.69-8.01-2.92-11.32a.05.05 0 0 0-.03-.02ZM8.85 14.4c-.98 0-1.78-.9-1.78-2 0-1.1.78-2 1.78-2 1 0 1.8.9 1.78 2 0 1.1-.78 2-1.78 2Zm6.3 0c-.98 0-1.78-.9-1.78-2 0-1.1.78-2 1.78-2 1 0 1.8.9 1.78 2 0 1.1-.78 2-1.78 2Z" />
        </svg>
      );
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 12 2.5Zm5.6 10.65a2.1 2.1 0 0 1-.82 1.65c.04.22.06.45.06.68 0 2.43-2.17 4.4-4.84 4.4s-4.84-1.97-4.84-4.4c0-.23.02-.46.06-.68a2.1 2.1 0 0 1-.82-1.65 1.9 1.9 0 0 1 3.1-1.46 6.8 6.8 0 0 1 2.2-.55l.52-2.46a.45.45 0 0 1 .53-.35l1.92.4a1.25 1.25 0 1 1-.18.88l-1.57-.33-.41 1.93a6.85 6.85 0 0 1 2.02.53 1.9 1.9 0 0 1 3.07 1.46ZM9.5 14a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1Zm5 0a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 0 0 0-2.1Zm-4.3 3.2a.35.35 0 0 0 .06.49 2.9 2.9 0 0 0 3.48 0 .35.35 0 0 0-.42-.56 2.2 2.2 0 0 1-2.64 0 .35.35 0 0 0-.48.07Z" />
        </svg>
      );
    case 'spotify':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5a9.5 9.5 0 1 0 9.5 9.5A9.51 9.51 0 0 0 12 2.5Zm4.36 13.71a.6.6 0 0 1-.82.2c-2.25-1.38-5.08-1.69-8.41-.93a.6.6 0 0 1-.27-1.17c3.65-.83 6.78-.48 9.3 1.07a.6.6 0 0 1 .2.83Zm1.16-2.59a.75.75 0 0 1-1.03.25c-2.58-1.58-6.51-2.04-9.56-1.12a.75.75 0 0 1-.44-1.43c3.49-1.06 7.82-.55 10.78 1.27a.75.75 0 0 1 .25 1.03Zm.1-2.69c-3.09-1.84-8.19-2.01-11.14-1.11a.9.9 0 0 1-.52-1.72c3.39-1.03 9.02-.83 12.58 1.28a.9.9 0 1 1-.92 1.55Z" />
        </svg>
      );
    case 'kick':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4.5 3h4.5v5.4h1.8V6.6h1.8V4.8H14.4V3h5.1v5.4h-1.8v1.8h-1.8v1.8h-1.8v1.8h1.8v1.8h1.8v1.8h1.8V21h-5.1v-1.8h-1.8v-1.8h-1.8v-1.8H9V21H4.5V3Z" />
        </svg>
      );
  }
}
