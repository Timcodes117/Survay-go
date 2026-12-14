import type { AddableFieldType } from "@/lib/form/factories";
import { delay } from "./storage";

/**
 * Planning conversation for the AI window. The user talks (voice or text)
 * until the plan is agreed, then the editor builds it live. The real client
 * will POST to a Worker route that asks Gemini for the same `PlanTurn` shape.
 */

export interface PlanField {
  type: AddableFieldType;
  title: string;
  required?: boolean;
  options?: string[];
}

export interface PlanPage {
  title: string;
  description?: string;
  fields: PlanField[];
}

export interface FormPlan {
  title: string;
  pages: PlanPage[];
}

export interface PlanSample {
  id: string;
  name: string;
  plan: FormPlan;
}

export interface PlanMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  samples?: PlanSample[];
  pickedSampleId?: string;
}

export interface PlanTurn {
  text: string;
  samples?: PlanSample[];
  plan?: FormPlan;
  /** The offered sample the reply started from, when the user chose in words. */
  pickedSampleId?: string;
  /** The user is happy with the plan: show it ready to build. */
  ready?: boolean;
}

export interface PlannerService {
  turn(input: {
    messages: PlanMessage[];
    plan: FormPlan | null;
  }): Promise<PlanTurn>;
}

export const planQuestionCount = (plan: FormPlan) =>
  plan.pages.reduce((sum, page) => sum + page.fields.length, 0);

const f = (
  type: AddableFieldType,
  title: string,
  extra: Partial<PlanField> = {},
): PlanField => ({ type, title, ...extra });

const contactPage = (optional: boolean): PlanPage => ({
  title: "Contact details",
  description: optional
    ? "Optional. Leave these blank to stay anonymous."
    : "So we can get back to you.",
  fields: [
    f("text", "Full name", { required: !optional }),
    f("email", "Email", { required: !optional }),
    f("phone", "Phone"),
  ],
});

interface Topic {
  match: RegExp;
  title: string;
  samples: (opts: { optionalContact: boolean }) => PlanSample[];
}

const TOPICS: Topic[] = [
  {
    match: /feedback|review|satisf|customer|store|visit|experience/,
    title: "Customer feedback survey",
    samples: ({ optionalContact }) => [
      {
        id: "quick",
        name: "Quick poll",
        plan: {
          title: "Quick feedback",
          pages: [
            {
              title: "Your feedback",
              fields: [
                f("radio", "How was your visit?", {
                  required: true,
                  options: ["Great", "Okay", "Not good"],
                }),
                f("radio", "Would you recommend us?", {
                  options: ["Yes", "Maybe", "No"],
                }),
                f("textarea", "Anything else?"),
              ],
            },
          ],
        },
      },
      {
        id: "standard",
        name: "Feedback survey",
        plan: {
          title: "Customer feedback survey",
          pages: [
            contactPage(optionalContact),
            {
              title: "About the visit",
              fields: [
                f("select", "Which store did you visit?", {
                  required: true,
                  options: ["Downtown", "Mall", "Airport"],
                }),
                f("date", "Date of visit"),
                f("checkbox", "What did you come in for?", {
                  options: ["Shopping", "Returns", "Advice", "Just browsing"],
                }),
              ],
            },
            {
              title: "Your feedback",
              fields: [
                f("radio", "Overall rating", {
                  required: true,
                  options: ["1", "2", "3", "4", "5"],
                }),
                f("textarea", "What did we do well?"),
                f("textarea", "What could be better?"),
              ],
            },
          ],
        },
      },
      {
        id: "detailed",
        name: "Detailed review",
        plan: {
          title: "Detailed customer review",
          pages: [
            contactPage(optionalContact),
            {
              title: "About the visit",
              fields: [
                f("select", "Which store did you visit?", {
                  required: true,
                  options: ["Downtown", "Mall", "Airport"],
                }),
                f("date", "Date of visit"),
                f("time", "Time of visit"),
                f("checkbox", "What did you come in for?", {
                  options: ["Shopping", "Returns", "Advice", "Just browsing"],
                }),
              ],
            },
            {
              title: "Service",
              fields: [
                f("radio", "How friendly was the staff?", {
                  options: ["1", "2", "3", "4", "5"],
                }),
                f("radio", "How long did you wait?", {
                  options: ["No wait", "Under 5 min", "5–15 min", "Longer"],
                }),
                f("radio", "Did you find what you needed?", {
                  options: ["Yes", "Partly", "No"],
                }),
              ],
            },
            {
              title: "Your feedback",
              fields: [
                f("radio", "Overall rating", {
                  required: true,
                  options: ["1", "2", "3", "4", "5"],
                }),
                f("radio", "Would you recommend us?", {
                  options: ["Yes", "Maybe", "No"],
                }),
                f("textarea", "What did we do well?"),
                f("textarea", "What could be better?"),
                f("image", "Add a photo (optional)"),
              ],
            },
          ],
        },
      },
    ],
  },
  {
    match: /event|regist|rsvp|conference|workshop|sign.?up|attend/,
    title: "Event registration",
    samples: () => [
      {
        id: "quick",
        name: "Quick RSVP",
        plan: {
          title: "RSVP",
          pages: [
            {
              title: "RSVP",
              fields: [
                f("text", "Full name", { required: true }),
                f("email", "Email", { required: true }),
                f("radio", "Will you attend?", {
                  required: true,
                  options: ["Yes", "No", "Maybe"],
                }),
              ],
            },
          ],
        },
      },
      {
        id: "standard",
        name: "Registration",
        plan: {
          title: "Event registration",
          pages: [
            contactPage(false),
            {
              title: "Your ticket",
              fields: [
                f("radio", "Ticket type", {
                  required: true,
                  options: ["General", "VIP", "Student"],
                }),
                f("checkbox", "Sessions you'd like to join", {
                  options: ["Keynote", "Workshops", "Networking"],
                }),
                f("select", "Dietary needs", {
                  options: ["None", "Vegetarian", "Vegan", "Halal", "Other"],
                }),
              ],
            },
          ],
        },
      },
      {
        id: "detailed",
        name: "Full application",
        plan: {
          title: "Event application",
          pages: [
            contactPage(false),
            {
              title: "About you",
              fields: [
                f("text", "Company or school"),
                f("text", "Role"),
                f("url", "LinkedIn or website"),
              ],
            },
            {
              title: "Your ticket",
              fields: [
                f("radio", "Ticket type", {
                  required: true,
                  options: ["General", "VIP", "Student"],
                }),
                f("checkbox", "Sessions you'd like to join", {
                  options: ["Keynote", "Workshops", "Networking"],
                }),
                f("select", "Dietary needs", {
                  options: ["None", "Vegetarian", "Vegan", "Halal", "Other"],
                }),
                f("textarea", "Anything we should know?"),
              ],
            },
          ],
        },
      },
    ],
  },
  {
    match: /job|apply|application|hiring|candidate|career/,
    title: "Job application",
    samples: () => [
      {
        id: "quick",
        name: "Quick interest",
        plan: {
          title: "Express interest",
          pages: [
            {
              title: "About you",
              fields: [
                f("text", "Full name", { required: true }),
                f("email", "Email", { required: true }),
                f("file", "CV / résumé", { required: true }),
              ],
            },
          ],
        },
      },
      {
        id: "standard",
        name: "Job application",
        plan: {
          title: "Job application",
          pages: [
            contactPage(false),
            {
              title: "Experience",
              fields: [
                f("select", "Role you're applying for", {
                  required: true,
                  options: ["Engineering", "Design", "Sales", "Operations"],
                }),
                f("number", "Years of experience"),
                f("file", "CV / résumé", { required: true }),
                f("url", "Portfolio or LinkedIn"),
              ],
            },
            {
              title: "A bit more",
              fields: [
                f("textarea", "Why do you want to join us?"),
                f("date", "Earliest start date"),
              ],
            },
          ],
        },
      },
      {
        id: "detailed",
        name: "Full application",
        plan: {
          title: "Full job application",
          pages: [
            contactPage(false),
            {
              title: "Experience",
              fields: [
                f("select", "Role you're applying for", {
                  required: true,
                  options: ["Engineering", "Design", "Sales", "Operations"],
                }),
                f("number", "Years of experience"),
                f("text", "Current employer"),
                f("file", "CV / résumé", { required: true }),
                f("url", "Portfolio or LinkedIn"),
              ],
            },
            {
              title: "Fit",
              fields: [
                f("textarea", "Why do you want to join us?"),
                f("textarea", "Tell us about a project you're proud of"),
                f("radio", "Work preference", {
                  options: ["On-site", "Hybrid", "Remote"],
                }),
              ],
            },
            {
              title: "Logistics",
              fields: [
                f("date", "Earliest start date"),
                f("text", "Salary expectation"),
                f("address", "Where are you based?"),
              ],
            },
          ],
        },
      },
    ],
  },
];

const GENERIC: Topic = {
  match: /.*/,
  title: "New form",
  samples: ({ optionalContact }) => [
    {
      id: "quick",
      name: "Short form",
      plan: {
        title: "Short form",
        pages: [
          {
            title: "Your answers",
            fields: [
              f("text", "Full name", { required: !optionalContact }),
              f("email", "Email", { required: !optionalContact }),
              f("textarea", "Your message", { required: true }),
            ],
          },
        ],
      },
    },
    {
      id: "standard",
      name: "Standard form",
      plan: {
        title: "Questionnaire",
        pages: [
          contactPage(optionalContact),
          {
            title: "Questions",
            fields: [
              f("radio", "How did you hear about us?", {
                options: ["Friend", "Social media", "Search", "Other"],
              }),
              f("textarea", "What would you like to tell us?", {
                required: true,
              }),
            ],
          },
        ],
      },
    },
    {
      id: "detailed",
      name: "Detailed form",
      plan: {
        title: "Detailed questionnaire",
        pages: [
          contactPage(optionalContact),
          {
            title: "About you",
            fields: [
              f("select", "Age range", {
                options: ["Under 18", "18–24", "25–34", "35–44", "45+"],
              }),
              f("address", "Where are you based?"),
            ],
          },
          {
            title: "Questions",
            fields: [
              f("radio", "How did you hear about us?", {
                options: ["Friend", "Social media", "Search", "Other"],
              }),
              f("radio", "Overall rating", {
                options: ["1", "2", "3", "4", "5"],
              }),
              f("textarea", "What would you like to tell us?", {
                required: true,
              }),
            ],
          },
        ],
      },
    },
  ],
};

const clonePlan = (plan: FormPlan): FormPlan =>
  JSON.parse(JSON.stringify(plan)) as FormPlan;

const describe = (plan: FormPlan) => {
  const q = planQuestionCount(plan);
  return `${plan.pages.length} page${plan.pages.length === 1 ? "" : "s"} · ${q} question${q === 1 ? "" : "s"}`;
};

const ADDABLE: Array<[RegExp, AddableFieldType, string]> = [
  [/e-?mail/, "email", "Email"],
  [/phone|mobile number/, "phone", "Phone"],
  [/birthday|date of birth/, "date", "Date of birth"],
  [/\bdate\b/, "date", "Date"],
  [/rating|rate|score/, "radio", "Overall rating"],
  [/photo|image|picture/, "image", "Photo"],
  [/file|upload|\bcv\b|resume|attachment/, "file", "File upload"],
  [/address|location/, "address", "Address"],
  [/website|\burl\b|link/, "url", "Website"],
  [/comment|feedback|message|anything else/, "textarea", "Any comments?"],
  [/\bname\b/, "text", "Full name"],
];

const STOP_WORDS = new Set([
  "about",
  "your",
  "what",
  "which",
  "when",
  "would",
  "could",
  "that",
  "this",
  "with",
  "from",
  "they",
  "there",
  "their",
  "have",
  "question",
  "questions",
  "field",
  "please",
  "remove",
  "delete",
  "drop",
]);

const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));

const allFields = (plan: FormPlan) => plan.pages.flatMap((p) => p.fields);

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Short answers to "required or optional?" and "rating, comment or both?". */
const isShortAnswer = (prompt: string) => prompt.split(/\s+/).length <= 5;

function setContactRequired(plan: FormPlan, required: boolean) {
  const contact = plan.pages.find((p) => /contact/i.test(p.title));
  if (!contact) return "This plan doesn't ask for contact details.";
  for (const field of contact.fields) {
    // Phone stays optional unless asked for by name.
    field.required = required && field.type !== "phone";
  }
  contact.description = required
    ? "So we can get back to you."
    : "Optional. Leave these blank to stay anonymous.";
  return required
    ? "Done. Name and email are required now."
    : "Done. Contact details are optional now.";
}

function addRatingOrComment(
  plan: FormPlan,
  want: { rating: boolean; comment: boolean },
) {
  const last = plan.pages[plan.pages.length - 1];
  const notes: string[] = [];
  if (want.rating && !allFields(plan).some((x) => /rating/i.test(x.title))) {
    last.fields.push(
      f("radio", "Overall rating", {
        required: true,
        options: ["1", "2", "3", "4", "5"],
      }),
    );
    notes.push("a 1 to 5 rating");
  }
  if (want.comment && !last.fields.some((x) => x.type === "textarea")) {
    last.fields.push(f("textarea", "Any comments?"));
    notes.push("a comment box");
  }
  if (notes.length === 0) return `${last.title} already has that.`;
  return `Added ${notes.join(" and ")} to ${last.title}.`;
}

/** Applies simple spoken or typed changes to the agreed plan. */
function revisePlan(plan: FormPlan, prompt: string): string | null {
  const last = plan.pages[plan.pages.length - 1];
  const mentionsContact = /contact|name|email|phone|details/.test(prompt);

  if (
    /\b(remove|drop|delete|take out|get rid of|don't need|do not need)\b/.test(
      prompt,
    )
  ) {
    const wanted = new Set(words(prompt));
    let best: { page: PlanPage; index: number; score: number } | null = null;
    for (const page of plan.pages) {
      page.fields.forEach((field, index) => {
        const score = words(field.title).filter((w) => wanted.has(w)).length;
        if (score > 0 && (!best || score > best.score)) {
          best = { page, index, score };
        }
      });
    }
    if (!best) return "I couldn't find that question. Which one should go?";
    const { page, index } = best as { page: PlanPage; index: number };
    const [removed] = page.fields.splice(index, 1);
    if (page.fields.length === 0 && plan.pages.length > 1) {
      plan.pages.splice(plan.pages.indexOf(page), 1);
      return `Removed **${removed.title}**, and the empty ${page.title} page with it.`;
    }
    return `Removed **${removed.title}**.`;
  }

  if (
    /\b(optional|anonymous)\b/.test(prompt) &&
    (mentionsContact || isShortAnswer(prompt))
  ) {
    return setContactRequired(plan, false);
  }
  if (
    /\b(required|mandatory|must)\b/.test(prompt) &&
    (mentionsContact || isShortAnswer(prompt))
  ) {
    return setContactRequired(plan, true);
  }

  const scale = prompt.match(/(?:one|1)\s*(?:to|-|–)\s*(five|5|ten|10)/);
  if (scale) {
    const max = /ten|10/.test(scale[1]) ? 10 : 5;
    const options = Array.from({ length: max }, (_, i) => String(i + 1));
    let rating = allFields(plan).find((x) => /rating/i.test(x.title));
    if (!rating) {
      rating = f("radio", "Overall rating", { required: true });
      last.fields.push(rating);
    }
    rating.type = "radio";
    rating.options = options;
    rating.title = `Overall rating, 1 to ${max}`;
    let note = `The rating is now 1 to ${max}.`;
    if (
      /both|comment/.test(prompt) &&
      !last.fields.some((x) => x.type === "textarea")
    ) {
      last.fields.push(f("textarea", "Any comments?"));
      note += " I added a comment box after it.";
    }
    return note;
  }

  if (isShortAnswer(prompt) && /\b(both|rating|comments?)\b/.test(prompt)) {
    const both = /\bboth\b/.test(prompt);
    return addRatingOrComment(plan, {
      rating: both || /rating/.test(prompt),
      comment: both || /comment/.test(prompt),
    });
  }

  if (/\b(add|include|also|ask|need|want)\b/.test(prompt)) {
    const hit = ADDABLE.find(([re]) => re.test(prompt));
    if (hit) {
      const [, type, title] = hit;
      const existing = allFields(plan).find(
        (x) => x.type === type && (type !== "radio" || /rating/i.test(x.title)),
      );
      if (existing && type !== "textarea") {
        return `The form already asks for **${existing.title}**.`;
      }
      const field = f(type, title);
      if (type === "radio") field.options = ["1", "2", "3", "4", "5"];
      last.fields.push(field);
      return `Added **${title}** to ${last.title}.`;
    }
    // "add a question about parking" -> a short-answer question on parking.
    const topic = prompt.match(
      /\b(?:about|on|for|asking(?: about)?|regarding)\s+(?:the\s+|their\s+|a\s+)?([a-z0-9' -]{3,40})/,
    );
    if (topic) {
      const title = capitalize(topic[1].trim().replace(/[?.!]+$/, ""));
      last.fields.push(f("text", title));
      return `Added a question about **${title.toLowerCase()}** to ${last.title}.`;
    }
  }
  return null;
}

const DONE_INTENT =
  /^(no|nope|nah|that'?s (it|all|fine|good)|looks (good|great|right)|all good|perfect|done|ready|go ahead|ship it|let'?s build|build( it)?|yes,? build)\b|\bbuild it\b|\bstart building\b|\bthat'?s everything\b/;

// Ordinals first, so "the second one" isn't read as "one".
const SAMPLE_PICKS: Array<[RegExp, number]> = [
  [/\b(second|2nd|middle|standard)\b|^(two|2)$/, 1],
  [/\b(third|3rd|last|detailed|full|longest|biggest)\b|^(three|3)$/, 2],
  [/\b(first|1st|quick|short|simple|poll|rsvp|smallest)\b|^(one|1)$/, 0],
];

function pickSample(samples: PlanSample[], prompt: string) {
  const byName = samples.find((s) => prompt.includes(s.name.toLowerCase()));
  if (byName) return byName;
  for (const [re, index] of SAMPLE_PICKS) {
    if (re.test(prompt) && samples[index]) return samples[index];
  }
  return null;
}

const offerSamples = (prompt: string): PlanTurn => {
  const topic = TOPICS.find((t) => t.match.test(prompt)) ?? GENERIC;
  const optionalContact = /optional|anonymous/.test(prompt);
  return {
    text: "Here are three ways to start. Which feels closest? Pick one, or tell me what to change.",
    samples: topic.samples({ optionalContact }),
  };
};

/** Local mock. Replace with an HTTP client for the Gemini Worker. */
export const localPlannerService: PlannerService = {
  async turn({ messages, plan }) {
    await delay(500);
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const prompt = lastUser?.text.toLowerCase().trim() ?? "";

    if (!plan) {
      // Samples were offered but the user answered in words instead of
      // tapping a card: pick the closest one rather than asking again.
      const offered = [...messages]
        .reverse()
        .find((m) => m.role === "assistant" && m.samples?.length);
      if (!offered?.samples) return offerSamples(prompt);

      const newTopic = TOPICS.find((t) => t.match.test(prompt));
      const offeredNames = offered.samples.map((s) => s.name).join("|");
      const picked = pickSample(offered.samples, prompt);
      if (
        !picked &&
        newTopic &&
        newTopic
          .samples({ optionalContact: false })
          .map((s) => s.name)
          .join("|") !== offeredNames
      ) {
        return offerSamples(prompt);
      }

      const sample = picked ?? offered.samples[1] ?? offered.samples[0];
      const next = clonePlan(sample.plan);
      const note = revisePlan(next, prompt);
      return {
        text: picked
          ? `${sampleFollowUp(sample)}${note ? ` ${note}` : ""}`
          : `I started from **${sample.name}**.${note ? ` ${note}` : ""} The plan is ${describe(next)}. Tell me what to change, or press Done planning.`,
        plan: next,
        pickedSampleId: sample.id,
      };
    }

    const next = clonePlan(plan);
    const note = revisePlan(next, prompt);
    if (note) {
      const changed = JSON.stringify(next) !== JSON.stringify(plan);
      return {
        text: changed
          ? `${note} The plan is ${describe(next)}. Anything else, or shall I build it?`
          : note,
        plan: changed ? next : undefined,
      };
    }
    if (DONE_INTENT.test(prompt)) {
      return {
        text: "Great, here's the plan. Press **Start building** when you're ready.",
        ready: true,
      };
    }
    const hasRating = next.pages.some((p) =>
      p.fields.some((x) => /rating/i.test(x.title)),
    );
    return {
      text: hasRating
        ? "I didn't catch a change there. You can ask me to add or remove questions, make contact details optional, or change the rating scale. Say **build it** when it looks right."
        : "Got it. Should the last page ask for a rating, a comment, or both?",
    };
  },
};

/** Message shown after the user picks a sample card. */
export function sampleFollowUp(sample: PlanSample) {
  const hasContact = sample.plan.pages.some((p) => /contact/i.test(p.title));
  return `Good choice: **${sample.name}**, ${describe(sample.plan)}.${
    hasContact ? " Should contact details be required or optional?" : ""
  } You can keep talking to change anything.`;
}
