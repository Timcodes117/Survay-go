/** Where to go after signing in. Only paths inside the app are allowed. */
export function nextFromLocation() {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  return next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

const INBOXES: Array<[RegExp, string]> = [
  [/@(gmail|googlemail)\.com$/, "https://mail.google.com"],
  [/@(outlook|hotmail|live|msn)\./, "https://outlook.live.com/mail"],
  [/@yahoo\./, "https://mail.yahoo.com"],
  [/@(icloud|me|mac)\.com$/, "https://www.icloud.com/mail"],
  [/@(proton\.me|protonmail\.com)$/, "https://mail.proton.me"],
];

/** Web inbox for the well-known providers, or nothing for other domains. */
export const inboxFor = (email: string) =>
  INBOXES.find(([pattern]) => pattern.test(email.trim().toLowerCase()))?.[1];
