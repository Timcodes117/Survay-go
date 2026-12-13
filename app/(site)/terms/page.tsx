import type { Metadata } from "next";
import { ContentPage } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "Terms of Service · Survay Go" };

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Terms of Service"
      intro="Draft placeholder. Replace with terms reviewed by counsel before launch."
    >
      <section>
        <h2>Using Survay Go</h2>
        <p>
          You are responsible for the forms you create and the data you collect
          with them, including getting any consent your respondents need to
          give.
        </p>
      </section>
      <section>
        <h2>Your content</h2>
        <p>
          You keep ownership of your forms and responses. We process them only
          to run the service for you.
        </p>
      </section>
      <section>
        <h2>Acceptable use</h2>
        <p>
          Don&apos;t use Survay Go to collect passwords or payment details under
          false pretenses, to send spam, or to break the law.
        </p>
      </section>
    </ContentPage>
  );
}
