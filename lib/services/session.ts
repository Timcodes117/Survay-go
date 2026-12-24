import { localAuthService } from "./auth";
import type { User } from "./types";

let source: () => Promise<User | null> = () =>
  localAuthService.getCurrentUser();

/** Lets the mocked AI and import services run on real server accounts. */
export const setSessionSource = (next: typeof source) => {
  source = next;
};

export const currentUser = () => source();
