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
  [/phone/, "phone", "Phone"],
  [/date|birthday/, "date", "Date"],
  [/rating|rate|score/, "radio", "Rating"],
  [/photo|image|picture/, "image", "Photo"],
  [/file|upload|cv|resume|attachment/, "file", "File upload"],
  [/address|location/, "address", "Address"],
  [/website|url|link/, "url", "Website"],
  [/comment|feedback|message|anything else/, "textarea", "Comments"],
  [/name/, "text", "Name"],
];

/** Applies simple spoken or typed changes to the agreed plan. */
function revisePlan(plan: FormPlan, prompt: string): string | null {
  const last = plan.pages[plan.pages.length - 1];
  const contact = plan.pages.find((p) => /contact/i.test(p.title));

  if (/optional/.test(prompt) && /contact|name|email|phone/.test(prompt)) {
    if (!contact) return null;
    for (const field of contact.fields) field.required = false;
    contact.description = "Optional. Leave these blank to stay anonymous.";
    return "Done. Contact details are optional now.";
  }
  const scale = prompt.match(/(?:one|1)\s*(?:to|-)\s*(five|5|ten|10)/);
  if (scale) {
    const max = /ten|10/.test(scale[1]) ? 10 : 5;
    const options = Array.from({ length: max }, (_, i) => String(i + 1));
    let rating = plan.pages
      .flatMap((p) => p.fields)
      .find((x) => /rating/i.test(x.title));
    if (!rating) {
      rating = f("radio", "Overall rating", { required: true });
      last.fields.unshift(rating);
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
  if (/\b(add|include|also|ask)\b/.test(prompt)) {
    const hit = ADDABLE.find(([re]) => re.test(prompt));
    if (hit) {
      const [, type, title] = hit;
      const field = f(type, title);
      if (type === "radio") field.options = ["1", "2", "3", "4", "5"];
      last.fields.push(field);
      return `Added **${title}** to ${last.title}.`;
    }
  }
  if (/\b(remove|drop|delete|no)\b/.test(prompt)) {
    for (const page of plan.pages) {
      const index = page.fields.findIndex((x) =>
        prompt.includes(x.title.toLowerCase().split(/[ ,]/)[0]),
      );
      if (index >= 0) {
        const [removed] = page.fields.splice(index, 1);
        return `Removed **${removed.title}**.`;
      }
    }
  }
  return null;
}

/** Local mock. Replace with an HTTP client for the Gemini Worker. */
export const localPlannerService: PlannerService = {
  async turn({ messages, plan }) {
    await delay(500);
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const prompt = lastUser?.text.toLowerCase() ?? "";

    if (!plan) {
      const topic = TOPICS.find((t) => t.match.test(prompt)) ?? GENERIC;
      const optionalContact = /optional|anonymous/.test(prompt);
      const samples = topic.samples({ optionalContact });
      return {
        text: "Here are three ways to start. Which feels closest? Pick one, or tell me what to change.",
        samples,
      };
    }

    const next = clonePlan(plan);
    const note = revisePlan(next, prompt);
    if (note) {
      return {
        text: `${note} The plan is ${describe(next)}. Anything else, or shall I build it?`,
        plan: next,
      };
    }
    const hasRating = next.pages.some((p) =>
      p.fields.some((x) => /rating/i.test(x.title)),
    );
    return {
      text: hasRating
        ? "Got it. You can ask me to add or remove questions, make contact details optional, or change the rating scale. When it looks right, press Done planning."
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
