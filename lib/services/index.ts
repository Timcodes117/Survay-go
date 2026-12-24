/**
 * Single place where the app picks its data implementations.
 *
 * Every screen talks to `api.*`. With NEXT_PUBLIC_API_URL set, data goes to
 * the server in `server/`. Without it, everything stays in this browser.
 * The AI assistant, planner and Google import are still local stand-ins.
 */
import { type AiService, localAiService } from "./ai";
import { type AssetsService, localAssetsService } from "./assets";
import { type AuthService, localAuthService } from "./auth";
import { type FormsService, localFormsService } from "./forms";
import {
  API_URL,
  httpAssetsService,
  httpAuthService,
  httpFormsService,
  httpPeopleService,
  httpResponsesService,
  httpSettingsService,
} from "./http";
import { type ImportService, localImportService } from "./imports";
import { localPeopleService, type PeopleService } from "./people";
import { localPlannerService, type PlannerService } from "./planner";
import { localResponsesService, type ResponsesService } from "./responses";
import { setSessionSource } from "./session";
import { localSettingsService, type SettingsService } from "./settings";

const online = API_URL !== "";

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
} = {
  auth: online ? httpAuthService : localAuthService,
  forms: online ? httpFormsService : localFormsService,
  responses: online ? httpResponsesService : localResponsesService,
  settings: online ? httpSettingsService : localSettingsService,
  ai: localAiService,
  planner: localPlannerService,
  assets: online ? httpAssetsService : localAssetsService,
  people: online ? httpPeopleService : localPeopleService,
  imports: localImportService,
};

if (online) setSessionSource(() => api.auth.getCurrentUser());

export * from "./types";

/** Human-readable message for any thrown value. */
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";
