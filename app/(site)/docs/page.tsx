import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "Documentation · Survay Go" };

const shortcuts = [
  ["V", "Pointer tool"],
  ["H", "Hand / pan tool"],
  ["Ctrl/Cmd + Z", "Undo"],
  ["Ctrl/Cmd + Shift + Z or Ctrl + Y", "Redo"],
  ["Ctrl/Cmd + F", "Search fields and routes"],
  ["Ctrl/Cmd + mouse wheel", "Zoom the canvas"],
  ["Esc", "Leave comment mode"],
];

export default function DocsPage() {
  return (
    <ContentPage
      eyebrow="Documentation"
      title="Getting started"
      intro="Everything you need to build, publish and analyse your first form."
    >
      <section>
        <h2>1. Create a form</h2>
        <p>
          From the{" "}
          <Link href="/dashboard" className="underline">
            dashboard
          </Link>
          , choose <b>New form</b>. Start blank, or open the sample survey to
          see every field type. Forms save automatically as you work.
        </p>
      </section>
      <section>
        <h2>2. Build on the canvas</h2>
        <ul>
          <li>
            Add fields from the toolbar&apos;s + menu or a page&apos;s + button.
          </li>
          <li>Click a field to edit it in the inspector on the right.</li>
          <li>Drag fields and pages in the sidebar to reorder them.</li>
          <li>Use a page break, or add pages, to split the form into steps.</li>
          <li>Ask the AI assistant to add fields or summarize the form.</li>
        </ul>
      </section>
      <section>
        <h2>3. Publish and share</h2>
        <p>
          Use <b>Publish</b> in the top bar to make the form live, then copy the
          public link. Respondents always see the published version. When you
          edit a live form, choose <b>Publish changes</b> to update it. Use{" "}
          <b>Preview draft</b> to test without saving a response.
        </p>
      </section>
      <section>
        <h2>4. Collect and export responses</h2>
        <p>
          The Responses tab shows a trend chart, a summary for every choice
          question and a searchable table. Export everything as CSV or JSON. In
          Settings you can set a thank-you message, a redirect URL, a retention
          period, webhooks, and close the form to new responses.
        </p>
      </section>
      <section>
        <h2>Keyboard shortcuts</h2>
        <table className="w-full text-sm">
          <tbody>
            {shortcuts.map(([keys, action]) => (
              <tr key={keys} className="border-b">
                <td className="py-2 pr-4 font-mono text-xs">{keys}</td>
                <td className="py-2 text-muted-foreground">{action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </ContentPage>
  );
}
