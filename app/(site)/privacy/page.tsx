import type { Metadata } from "next";
import { ContentPage } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "Privacy Policy · Survay Go" };

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="Draft placeholder. Replace with a reviewed policy before launch."
    >
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: your name and email address.</li>
          <li>The forms you build and the responses they receive.</li>
          <li>Basic usage data to keep the service reliable.</li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>
          To run the product, deliver responses and webhooks you configure, and
          power the AI assistant when you use it. We don&apos;t sell personal
          data.
        </p>
      </section>
      <section>
        <h2>Retention</h2>
        <p>
          Each form has a response retention setting. Responses older than that
          period are deleted.
        </p>
      </section>
    </ContentPage>
  );
}
