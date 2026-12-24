import { localAuthService } from "./auth";
import { delay, readJson, writeJson } from "./storage";
import { ServiceError, type UserPreferences } from "./types";

/** Account preferences. The Cloudflare version keeps one row per user. */
export interface PreferencesService {
  get(): Promise<UserPreferences>;
  update(patch: Partial<UserPreferences>): Promise<UserPreferences>;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultFormStyle: "sections",
  responseSummary: "daily",
  emailComments: true,
  emailDeliveryProblems: true,
};

const key = (userId: string) => `preferences:${userId}`;

export const readPreferences = (userId: string): UserPreferences => ({
  ...DEFAULT_PREFERENCES,
  ...readJson<Partial<UserPreferences>>(key(userId), {}),
});

async function requireUserId() {
  const user = await localAuthService.getCurrentUser();
  if (!user) throw new ServiceError("Please log in again.", "unauthenticated");
  return user.id;
}

export const localPreferencesService: PreferencesService = {
  async get() {
    const userId = await requireUserId();
    await delay();
    return readPreferences(userId);
  },

  async update(patch) {
    const userId = await requireUserId();
    const next = { ...readPreferences(userId), ...patch };
    writeJson(key(userId), next);
    await delay();
    return next;
  },
};
