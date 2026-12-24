import { isLayoutFieldType } from "@/lib/form/element-groups";
import { localAssetsService } from "./assets";
import { localAuthService } from "./auth";
import { readForms } from "./form-store";
import { localPeopleService } from "./people";
import { readResponses } from "./responses";
import { type SearchResults, ServiceError } from "./types";

export interface SearchService {
  /** Looks through forms, questions, assets and people. */
  query(text: string): Promise<SearchResults>;
}

const PER_GROUP = 5;

export const localSearchService: SearchService = {
  async query(text) {
    const user = await localAuthService.getCurrentUser();
    if (!user) {
      throw new ServiceError("Please log in again.", "unauthenticated");
    }
    const needle = text.trim().toLowerCase();
    if (!needle) return { forms: [], questions: [], assets: [], people: [] };
    const hit = (value: string) => value.toLowerCase().includes(needle);
    const forms = Object.values(readForms())
      .filter((form) => form.ownerId === user.id)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    const [assets, people] = await Promise.all([
      localAssetsService.list(),
      localPeopleService.list(),
    ]);
    return {
      forms: forms
        .filter((form) => hit(form.title))
        .slice(0, PER_GROUP)
        .map((form) => ({
          id: form.id,
          title: form.title,
          status: form.status,
          responseCount: readResponses(form.id).length,
        })),
      questions: forms
        .flatMap((form) =>
          form.pages
            .flatMap((page) => page.elements)
            .filter((el) => !isLayoutFieldType(el.type) && hit(el.title ?? ""))
            .map((el) => ({
              id: el.id,
              formId: form.id,
              formTitle: form.title,
              title: el.title ?? "",
              type: el.type,
            })),
        )
        .slice(0, PER_GROUP),
      assets: assets
        .filter((asset) => hit(asset.name))
        .slice(0, PER_GROUP)
        .map(({ id, name, size }) => ({ id, name, size })),
      people: people
        .filter((person) => hit(person.name) || hit(person.email))
        .slice(0, PER_GROUP)
        .map(({ id, name, email }) => ({ id, name, email })),
    };
  },
};
