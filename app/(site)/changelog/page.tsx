import type { Metadata } from "next";
import { ContentPage } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "Changelog · Survay Go" };

const entries = [
  {
    date: "December 2026",
    title: "Publishing, responses and accounts",
    items: [
      "Sign up and log in, with protected dashboard routes.",
      "A forms dashboard: create, rename, duplicate and delete forms.",
      "Forms save automatically, one per link.",
      "Publish forms to a public link with multi-page steps and validation.",
      "Responses tab with trend chart, choice summaries, table and CSV/JSON export.",
      "Settings now save: webhooks, redirect, thank-you message, retention.",
      "Streaming AI assistant that can add fields for you.",
      "Undo and redo with Ctrl/Cmd + Z and Ctrl/Cmd + Shift + Z.",
    ],
  },
  {
    date: "November 2026",
    title: "Editor foundations",
    items: [
      "Canvas editor with zoom, pan and page detection.",
      "Inspector for every field type, field comments and search.",
      "New landing page and auth screens.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <ContentPage
      eyebrow="Changelog"
      title="What's new"
      intro="Product updates and release notes."
    >
      {entries.map((entry) => (
        <section key={entry.date} className="border-l pl-6">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {entry.date}
          </p>
          <h2>{entry.title}</h2>
          <ul>
            {entry.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ))}
    </ContentPage>
  );
}
