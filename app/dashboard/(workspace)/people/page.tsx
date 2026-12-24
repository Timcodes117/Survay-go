"use client";

import {
  Check,
  ChevronDown,
  Ellipsis,
  FileUp,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { PersonAvatar } from "@/components/person-avatar";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { DataTable, Td, Th } from "@/components/ui/table";
import {
  LoadError,
  PageHeading,
  TableSkeleton,
  WorkspacePage,
} from "@/components/workspace/page";
import {
  AddContactDialog,
  type CollaboratorRole,
  ImportContactsDialog,
  InviteDialog,
  RemovePersonDialog,
  ROLES,
} from "@/components/workspace/people-dialogs";
import { useAuth } from "@/contexts/auth";
import { showToast } from "@/contexts/toast";
import { useLoad } from "@/hooks/use-load";
import { plural, shortDate } from "@/lib/format";
import { api, errorMessage, type Person } from "@/lib/services";

type Tab = "collaborators" | "contacts";
type OpenDialog = "invite" | "contact" | "import" | null;

function RoleMenu({
  person,
  onRole,
  onRemove,
}: {
  person: Person;
  onRole: (role: CollaboratorRole) => void;
  onRemove: () => void;
}) {
  const current = ROLES.find((role) => role.id === person.role);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          aria-label={`Role of ${person.name}: ${current?.label}`}
        >
          {current?.label} <ChevronDown className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[290px]">
        {ROLES.map(({ id, label, hint }) => (
          <DropdownMenuItem
            key={id}
            className="items-start py-2.5"
            onSelect={() => id !== person.role && onRole(id)}
          >
            <Check
              className={`mt-0.5 ${id === person.role ? "" : "opacity-0"}`}
            />
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="block text-[13px] text-muted-foreground">
                {hint}
              </span>
            </span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>
          <Trash2 /> Remove from workspace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RemoveMenu({
  person,
  onRemove,
}: {
  person: Person;
  onRemove: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Actions for ${person.name}`}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[230px]">
        <DropdownMenuItem variant="destructive" onSelect={onRemove}>
          <Trash2 />
          {person.role === "contact"
            ? "Remove contact"
            : "Remove from workspace"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function PeoplePage() {
  const { user } = useAuth();
  const { data: people, setData, error, reload } = useLoad(api.people.list);
  const [tab, setTab] = useState<Tab>("collaborators");
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [removing, setRemoving] = useState<Person | null>(null);
  const [resending, setResending] = useState<string | null>(null);

  const collaborators = people?.filter((p) => p.role !== "contact");
  const contacts = people?.filter((p) => p.role === "contact");
  const shown = tab === "contacts" ? contacts : collaborators;
  const close = () => setDialog(null);

  const drop = (ids: string[]) =>
    setData((all) => all?.filter((p) => !ids.includes(p.id)) ?? null);

  const onInvited = (added: Person[]) => {
    void reload();
    setTab("collaborators");
    showToast(
      added.length === 1
        ? `Invite sent to ${added[0].email}`
        : `${added.length} invites sent`,
      {
        action: {
          label: "Undo",
          onClick: () => {
            const ids = added.map((person) => person.id);
            drop(ids);
            Promise.all(ids.map((id) => api.people.remove(id))).catch((err) => {
              showToast(errorMessage(err));
              void reload();
            });
          },
        },
      },
    );
  };

  const onRole = async (person: Person, role: CollaboratorRole) => {
    try {
      const next = await api.people.updateRole(person.id, role);
      setData((all) => all?.map((p) => (p.id === next.id ? next : p)) ?? null);
      showToast(
        `${person.name} is now ${role === "editor" ? "an editor" : "a viewer"}`,
      );
    } catch (err) {
      showToast(errorMessage(err));
    }
  };

  const resend = async (person: Person) => {
    setResending(person.id);
    try {
      await api.people.resendInvite(person.id);
      showToast(`Invite sent again to ${person.email}`);
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setResending(null);
    }
  };

  const role = (person: Person) =>
    person.isYou ? (
      "Owner"
    ) : (
      <RoleMenu
        person={person}
        onRole={(next) => void onRole(person, next)}
        onRemove={() => setRemoving(person)}
      />
    );
  const resendButton = (person: Person, variant: "ghost" | "secondary") => (
    <Button
      variant={variant}
      size="sm"
      disabled={resending === person.id}
      onClick={() => void resend(person)}
    >
      Resend
    </Button>
  );
  const avatar = (person: Person, className?: string) => (
    <PersonAvatar
      name={person.name}
      id={person.id}
      you={person.isYou}
      src={person.isYou ? user?.avatarUrl : undefined}
      className={className}
    />
  );

  return (
    <WorkspacePage>
      <PageHeading
        title="People"
        actions={
          <>
            <Button
              variant="outline"
              className="max-sm:hidden"
              disabled={!people}
              onClick={() => setDialog("import")}
            >
              <FileUp /> Import contacts
            </Button>
            <Button
              className="max-sm:h-11"
              onClick={() =>
                setDialog(tab === "contacts" ? "contact" : "invite")
              }
            >
              {tab === "contacts" ? (
                <>
                  <Plus />
                  <span>
                    Add<span className="max-sm:hidden"> a contact</span>
                  </span>
                </>
              ) : (
                <>
                  <UserPlus />
                  <span>
                    Invite<span className="max-sm:hidden"> people</span>
                  </span>
                </>
              )}
            </Button>
          </>
        }
      >
        Who can open and edit forms in this workspace.
      </PageHeading>
      <div className="mt-3.5 sm:mt-7">
        <Segmented
          label="Show"
          value={tab}
          onChange={setTab}
          className="max-sm:flex max-sm:w-full max-sm:[&>button]:flex-1"
          options={[
            {
              value: "collaborators",
              label: "Collaborators",
              count: collaborators?.length,
            },
            { value: "contacts", label: "Contacts", count: contacts?.length },
          ]}
        />
      </div>
      <div className="mt-1.5 flex flex-1 flex-col sm:mt-4">
        {error && !people ? (
          <LoadError what="your people" onRetry={reload} />
        ) : !shown ? (
          <TableSkeleton rows={4} round />
        ) : tab === "contacts" && !shown.length ? (
          <EmptyState
            panel
            className="max-sm:my-auto"
            illustration="empty-contacts"
            title="No contacts yet"
            actions={
              <>
                <Button onClick={() => setDialog("contact")}>
                  <Plus /> Add a contact
                </Button>
                <Button variant="outline" onClick={() => setDialog("import")}>
                  Import contacts
                </Button>
              </>
            }
          >
            Add the people who should be able to open forms shared with
            Contacts, or import a list.
          </EmptyState>
        ) : tab === "collaborators" && shown.length === 1 ? (
          <EmptyState
            panel
            className="max-sm:my-auto"
            illustration="empty-people"
            title="Just you so far"
            actions={
              <Button onClick={() => setDialog("invite")}>
                <UserPlus /> Invite people
              </Button>
            }
          >
            Invite editors to build forms with you, or viewers to read
            responses.
          </EmptyState>
        ) : (
          <>
            <ul className="sm:hidden">
              {shown.map((person) => (
                <li
                  key={person.id}
                  className="flex min-h-[68px] items-center gap-3 border-b"
                >
                  {avatar(person, "size-10")}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">
                      {person.name}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {person.isYou
                        ? "You · owner"
                        : person.status === "invited"
                          ? "Invite pending"
                          : person.email}
                    </p>
                  </div>
                  {person.isYou ? null : person.role === "contact" ? (
                    <RemoveMenu
                      person={person}
                      onRemove={() => setRemoving(person)}
                    />
                  ) : person.status === "invited" ? (
                    <>
                      {resendButton(person, "secondary")}
                      <RemoveMenu
                        person={person}
                        onRemove={() => setRemoving(person)}
                      />
                    </>
                  ) : (
                    role(person)
                  )}
                </li>
              ))}
            </ul>
            <div className="max-sm:hidden">
              <DataTable>
                <thead>
                  <tr>
                    <Th>Name</Th>
                    <Th>{tab === "contacts" ? "Can open" : "Role"}</Th>
                    <Th>Status</Th>
                    <Th>Added</Th>
                    <Th>
                      <span className="sr-only">Actions</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((person) => (
                    <tr key={person.id}>
                      <Td className="max-w-80">
                        <span className="flex items-center gap-3">
                          {avatar(person)}
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">
                              {person.name}
                              {person.isYou ? (
                                <span className="font-normal text-muted-foreground">
                                  {" "}
                                  (you)
                                </span>
                              ) : null}
                            </span>
                            <span className="block truncate text-[13px] text-muted-foreground">
                              {person.email}
                            </span>
                          </span>
                        </span>
                      </Td>
                      <Td>
                        {person.role === "contact"
                          ? "Contacts-only forms"
                          : role(person)}
                      </Td>
                      <Td>
                        {person.role === "contact" ? (
                          <Chip>Contact</Chip>
                        ) : person.status === "invited" ? (
                          <Chip tone="warn">Invite pending</Chip>
                        ) : (
                          <Chip tone="live">Active</Chip>
                        )}
                      </Td>
                      <Td className="text-muted-foreground">
                        {shortDate(person.addedAt)}
                      </Td>
                      <Td className="text-right">
                        {person.isYou ? null : person.status === "invited" ? (
                          resendButton(person, "ghost")
                        ) : (
                          <RemoveMenu
                            person={person}
                            onRemove={() => setRemoving(person)}
                          />
                        )}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </div>
          </>
        )}
      </div>
      <InviteDialog
        open={dialog === "invite"}
        onClose={close}
        onInvited={onInvited}
      />
      <AddContactDialog
        open={dialog === "contact"}
        onClose={close}
        onAdded={(person) => {
          void reload();
          setTab("contacts");
          showToast(`${person.name} added to contacts`);
        }}
      />
      <ImportContactsDialog
        open={dialog === "import"}
        onClose={close}
        people={people ?? []}
        onImported={(added) => {
          void reload();
          setTab("contacts");
          showToast(`${plural(added, "contact")} added`);
        }}
      />
      <RemovePersonDialog
        person={removing}
        onClose={() => setRemoving(null)}
        onRemoved={(gone) => {
          drop([gone.id]);
          showToast(`${gone.name} removed`);
        }}
      />
    </WorkspacePage>
  );
}
