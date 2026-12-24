/**
 * Single place where the app picks its data implementations.
 *
 * Every screen talks to `api.*`, never to localStorage directly. To move to
 * the Cloudflare backend, write `http*Service` objects that satisfy the same
 * interfaces (fetching the Worker with `api.auth.getIdToken()` as a Bearer
 * token) and swap them in here.
 */
import { type AiService, localAiService } from "./ai";
import { type AssetsService, localAssetsService } from "./assets";
import { type AuthService, localAuthService } from "./auth";
import { type FormsService, localFormsService } from "./forms";
import { type ImportService, localImportService } from "./imports";
import {
  localNotificationsService,
  type NotificationsService,
} from "./notifications";
import { localPeopleService, type PeopleService } from "./people";
import { localPlannerService, type PlannerService } from "./planner";
import {
  localPreferencesService,
  type PreferencesService,
} from "./preferences";
import { localResponsesService, type ResponsesService } from "./responses";
import { localSearchService, type SearchService } from "./search";
import { localSettingsService, type SettingsService } from "./settings";

export const api: {
  auth: AuthService;
  forms: FormsService;
  responses: ResponsesService;
  settings: SettingsService;
  ai: AiService;
  planner: PlannerService;
  assets: AssetsService;
  people: PeopleService;
  imports: ImportService;
  preferences: PreferencesService;
  notifications: NotificationsService;
  search: SearchService;
} = {
  auth: localAuthService,
  forms: localFormsService,
  responses: localResponsesService,
  settings: localSettingsService,
  ai: localAiService,
  planner: localPlannerService,
  assets: localAssetsService,
  people: localPeopleService,
  imports: localImportService,
  preferences: localPreferencesService,
  notifications: localNotificationsService,
  search: localSearchService,
};

export * from "./types";

/** Human-readable message for any thrown value. */
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
