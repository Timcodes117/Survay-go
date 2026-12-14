import type { GoogleForm } from "@/lib/form/google-forms";

/**
 * Sample Google Forms (raw Forms API JSON) for the local import mock. Between
 * them they cover every item type the mapper handles.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const SAMPLE_GOOGLE_FORMS: { form: GoogleForm; updatedAgo: number }[] = [
  {
    updatedAgo: 2 * HOUR,
    form: {
      formId: "1FAkeCustomerFeedbackSurvey0001abcdEFGH",
      info: {
        title: "Customer feedback survey",
        description: "Tell us how we did. It takes about two minutes.",
      },
      settings: { emailCollectionType: "RESPONDER_INPUT" },
      items: [
        {
          itemId: "a1",
          title: "How did you hear about us?",
          questionItem: {
            question: {
              required: true,
              choiceQuestion: {
                type: "RADIO",
                options: [
                  { value: "Search engine" },
                  { value: "Social media" },
                  { value: "A friend" },
                  { isOther: true },
                ],
              },
            },
          },
        },
        {
          itemId: "a2",
          title: "How likely are you to recommend us?",
          questionItem: {
            question: {
              required: true,
              scaleQuestion: {
                low: 0,
                high: 10,
                lowLabel: "Not likely",
                highLabel: "Very likely",
              },
            },
          },
        },
        {
          itemId: "a3",
          title: "Rate your experience",
          questionItem: {
            question: {
              ratingQuestion: { ratingScaleLevel: 5, iconType: "STAR" },
            },
          },
        },
        {
          itemId: "a4",
          title: "Rate each part of your visit",
          questionGroupItem: {
            questions: [
              { rowQuestion: { title: "Checkout" } },
              { rowQuestion: { title: "Delivery" } },
              { rowQuestion: { title: "Support" } },
            ],
            grid: {
              columns: {
                type: "RADIO",
                options: [
                  { value: "Poor" },
                  { value: "Okay" },
                  { value: "Good" },
                  { value: "Great" },
                ],
              },
            },
          },
        },
        { itemId: "a5", title: "Anything else?", pageBreakItem: {} },
        {
          itemId: "a6",
          title: "What could we do better?",
          questionItem: { question: { textQuestion: { paragraph: true } } },
        },
        {
          itemId: "a7",
          title: "Which products do you use?",
          questionItem: {
            question: {
              choiceQuestion: {
                type: "CHECKBOX",
                options: [
                  { value: "Mobile app" },
                  { value: "Website" },
                  { value: "In store" },
                ],
              },
            },
          },
        },
      ],
    },
  },
  {
    updatedAgo: 3 * DAY,
    form: {
      formId: "1FAkeEventRegistration00002abcdEFGHijkl",
      info: {
        title: "Workshop registration",
        description: "Save your seat for the spring workshop series.",
      },
      items: [
        {
          itemId: "b1",
          title: "Full name",
          questionItem: { question: { required: true, textQuestion: {} } },
        },
        {
          itemId: "b2",
          title: "Which session?",
          questionItem: {
            question: {
              required: true,
              choiceQuestion: {
                type: "DROP_DOWN",
                options: [
                  { value: "Morning" },
                  { value: "Afternoon" },
                  { value: "Evening" },
                ],
              },
            },
          },
        },
        {
          itemId: "b3",
          title: "Preferred start",
          questionItem: {
            question: {
              dateQuestion: { includeTime: true, includeYear: true },
            },
          },
        },
        {
          itemId: "b4",
          title: "How long can you stay?",
          questionItem: { question: { timeQuestion: { duration: true } } },
        },
        {
          itemId: "b5",
          title: "Venue map",
          imageItem: {
            image: {
              contentUri: "https://lh3.googleusercontent.com/sample-venue-map",
              altText: "Venue map",
            },
          },
        },
        {
          itemId: "b6",
          title: "Accessibility",
          description: "Let us know what would make the day easier for you.",
          pageBreakItem: {},
        },
        {
          itemId: "b7",
          title: "Do you need any of these?",
          questionItem: {
            question: {
              choiceQuestion: {
                type: "CHECKBOX",
                options: [
                  { value: "Step-free access" },
                  { value: "Captions" },
                  { value: "Quiet room" },
                ],
              },
            },
          },
        },
        {
          itemId: "b8",
          title: "Upload a photo ID",
          questionItem: {
            question: {
              fileUploadQuestion: {
                types: ["IMAGE", "PDF"],
                maxFiles: 1,
                maxFileSize: "10485760",
              },
            },
          },
        },
      ],
    },
  },
  {
    updatedAgo: 12 * DAY,
    form: {
      formId: "1FAkeTeamQuiz000000003abcdEFGHijklmnop",
      info: {
        title: "Onboarding quiz",
        description: "Check what stuck from week one.",
      },
      settings: {
        quizSettings: { isQuiz: true },
        emailCollectionType: "VERIFIED",
      },
      items: [
        {
          itemId: "c1",
          title: "Welcome",
          description: "Ten quick questions. No pressure.",
          textItem: {},
        },
        {
          itemId: "c2",
          title: "Who approves expenses over $500?",
          questionItem: {
            question: {
              required: true,
              grading: { pointValue: 1 },
              choiceQuestion: {
                type: "RADIO",
                options: [
                  { value: "Your manager", goToAction: "NEXT_SECTION" },
                  { value: "Finance", goToAction: "NEXT_SECTION" },
                  { value: "Anyone" },
                ],
              },
            },
          },
        },
        {
          itemId: "c3",
          title: "Intro video",
          videoItem: {
            video: {
              youtubeUri: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
            },
          },
        },
        {
          itemId: "c4",
          title: "When is payroll?",
          questionItem: { question: { timeQuestion: {} } },
        },
        { itemId: "c5", title: "Seating chart (add-on item)" },
      ],
    },
  },
];
