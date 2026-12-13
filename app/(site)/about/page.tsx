import type { Metadata } from "next";
import { ContentPage } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "About · Survay Go" };

export default function AboutPage() {
  return (
    <ContentPage
      eyebrow="About"
      title="Forms that build themselves, with you in control"
      intro="Survay Go is a visual, AI-assisted builder for forms and surveys."
    >
      <section>
        <h2>Why we&apos;re building it</h2>
        <p>
          Good surveys take careful wording, sensible structure and a clean
          respondent experience. Most tools make you choose between speed and
          control. Survay Go gives you a canvas you can edit directly and an
          assistant that drafts and changes fields for you, so you spend your
          time on the questions rather than the tooling.
        </p>
      </section>
      <section>
        <h2>What you can do today</h2>
        <ul>
          <li>Design multi-page forms on a zoomable canvas.</li>
          <li>Use 20+ field types, from short answers to file uploads.</li>
          <li>Comment on fields and undo or redo any change.</li>
          <li>Publish a shareable link and watch responses arrive.</li>
          <li>Export responses as CSV or JSON.</li>
        </ul>
      </section>
    </ContentPage>
  );
}
