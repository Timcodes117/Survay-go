import { localAuthService } from "./auth";
import { readForms } from "./form-store";
import { readResponses } from "./responses";
import { delay, readJson, writeJson } from "./storage";
import { type AppNotification, ServiceError } from "./types";

/**
 * The bell in the workspace header. The server will also send comments,
 * webhook failures and accepted invites; nothing local creates those.
 */
export interface NotificationsService {
  /** Newest first. */
  list(): Promise<AppNotification[]>;
  markAllRead(): Promise<void>;
}

const MAX = 20;
const readKey = (userId: string) => `notifications:read:${userId}`;

async function requireUserId() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user.id;
}

const dayOf = (timestamp: number) => new Date(timestamp).toDateString();

/** Groups each form's answers by day: "14 new responses on Event sign-up". */
export const localNotificationsService: NotificationsService = {
  async list() {
    const userId = await requireUserId();
    await delay();
    const readUntil = readJson<number>(readKey(userId), 0);
    const items: AppNotification[] = [];
    for (const form of Object.values(readForms())) {
      if (form.ownerId !== userId) continue;
      const days = new Map<string, { count: number; latest: number }>();
      for (const { submittedAt } of readResponses(form.id)) {
        const day = days.get(dayOf(submittedAt)) ?? { count: 0, latest: 0 };
        day.count += 1;
        day.latest = Math.max(day.latest, submittedAt);
        days.set(dayOf(submittedAt), day);
      }
      for (const [day, { count, latest }] of days) {
        items.push({
          id: `${form.id}:${day}`,
          kind: "responses",
          lead: `${count} new response${count === 1 ? "" : "s"}`,
          text: `on ${form.title}`,
          href: `/dashboard/${form.id}/responses`,
          createdAt: latest,
          read: latest <= readUntil,
        });
      }
    }
    return items.sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX);
  },

  async markAllRead() {
    writeJson(readKey(await requireUserId()), Date.now());
  },
};
