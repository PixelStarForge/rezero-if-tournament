interface FactionCrestProps {
  crest: string;
  size?: number;
  color?: string;
  className?: string;
}

/**
 * Clean monoline geometric emblems — one distinct mark per Re:Zero IF faction.
 */
export function FactionCrest({
  crest,
  size = 24,
  color = 'currentColor',
  className,
}: FactionCrestProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {crest === 'envy' && (
        <>
          <circle cx="16" cy="16" r="10.5" />
          <path d="M16 5.5v21" />
          <path d="M9 16c2.2-3.2 4.5-4.8 7-4.8s4.8 1.6 7 4.8c-2.2 3.2-4.5 4.8-7 4.8s-4.8-1.6-7-4.8Z" />
          <circle cx="16" cy="16" r="2" fill={color} stroke="none" />
        </>
      )}
      {crest === 'pride' && (
        <>
          <path d="M16 4l4 8.5L28 16l-8 3.5L16 28l-4-8.5L4 16l8-3.5Z" />
          <circle cx="16" cy="16" r="3" />
        </>
      )}
      {crest === 'wrath' && (
        <>
          <path d="M7 24L25 8" />
          <path d="M25 24L7 8" />
          <path d="M16 4v24" />
          <circle cx="16" cy="16" r="6" />
        </>
      )}
      {crest === 'sloth' && (
        <>
          <path d="M21 7.5A9.5 9.5 0 1 0 21 24.5a7.5 7.5 0 1 1 0-17Z" />
          <path d="M22.5 14l1 2 2 1-2 1-1 2-1-2-2-1 2-1Z" />
        </>
      )}
      {crest === 'greed' && (
        <>
          <polygon points="16,4 27,16 16,28 5,16" />
          <polygon points="16,9.5 21.5,16 16,22.5 10.5,16" />
          <circle cx="16" cy="16" r="1.8" fill={color} stroke="none" />
        </>
      )}
      {crest === 'gluttony' && (
        <>
          <path d="M6 12c3.5-4.5 16.5-4.5 20 0" />
          <path d="M6 20c3.5 4.5 16.5 4.5 20 0" />
          <path d="M9 12l2.5 4L9 20" />
          <path d="M16 9l2 7-2 7-2-7Z" />
          <path d="M23 12l-2.5 4 2.5 4" />
        </>
      )}
      {crest === 'revenge' && (
        <>
          <path d="M16 4v22" />
          <path d="M10.5 20.5L16 26l5.5-5.5" />
          <path d="M9 10h14" />
          <path d="M6 15l4-5 6 3 6-3 4 5" />
        </>
      )}
      {crest === 'sasageru' && (
        <>
          <circle cx="16" cy="16" r="11" strokeDasharray="3 2.5" />
          <path d="M16 7l7 9-7 9-7-9Z" />
          <path d="M9 16h14" />
        </>
      )}
      {crest === 'alcor' && (
        <>
          <circle cx="16" cy="16" r="9.5" />
          <path d="M4.5 20.5C9.5 13 22.5 13 27.5 20.5" />
          <circle cx="16" cy="11.5" r="2.2" fill={color} stroke="none" />
        </>
      )}
    </svg>
  );
}
