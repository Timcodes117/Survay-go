"use client";

import { Users2 } from "lucide-react";
import { PeopleManager } from "@/components/workspace/people-manager";

export default function PeoplePage() {
  return (
    <div className="flex-1 p-4 sm:p-6">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <Users2 className="size-6 text-muted-foreground" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">People</h1>
            <p className="text-sm text-muted-foreground">
              Collaborators who build forms with you, and contacts who can open
              forms shared with Contacts.
            </p>
          </div>
        </div>
        <PeopleManager />
      </div>
    </div>
  );
}
