/**
 * Google's four-colour "G", inline rather than as a PNG.
 *
 * Google's brand guidelines require the mark be reproduced in its exact colours, so this one icon
 * deliberately does NOT use `currentColor` like the lucide icons elsewhere. Inlining keeps it
 * crisp at any size and saves a request on a page whose whole job is to load fast.
 */
export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className={className}>
      <path
        fill="#4285F4"
        d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84a10.13 10.13 0 0 1-4.4 6.65v5.52h7.11c4.16-3.83 6.57-9.47 6.57-16.18Z"
      />
      <path
        fill="#34A853"
        d="M24 46c5.94 0 10.92-1.97 14.56-5.32l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.3-9.07H4.34v5.7A21.99 21.99 0 0 0 24 46Z"
      />
      <path
        fill="#FBBC05"
        d="M11.7 28.19A13.2 13.2 0 0 1 11.7 19.81V14.1H4.34a21.99 21.99 0 0 0 0 19.79l7.36-5.7Z"
      />
      <path
        fill="#EA4335"
        d="M24 9.62c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 3.05 29.93 1 24 1 15.4 1 7.96 5.93 4.34 14.1l7.36 5.71C13.42 13.49 18.27 9.62 24 9.62Z"
      />
    </svg>
  );
}
