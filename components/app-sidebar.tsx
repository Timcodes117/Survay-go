"use client";

import {
  IconFolder,
  IconHelp,
  IconLayoutGrid,
  IconSettings,
} from "@tabler/icons-react";
import { Users2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import * as React from "react";
import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { AssetsLibrary } from "@/components/workspace/assets-library";
import { PeopleManager } from "@/components/workspace/people-manager";
import { useAuth } from "@/contexts/auth";
import {
  FORMS_CHANGED_EVENT,
  useFormWorkspace,
} from "@/contexts/form-workspace";
import { api, type FormSummary } from "@/lib/services";
import { ScrollArea } from "./ui/scroll-area";

const navMainItems = [
  {
    title: "Assets",
    url: "/dashboard/assets",
    icon: IconFolder,
  },
  {
    title: "People",
    url: "/dashboard/people",
    icon: Users2,
  },
];

function useRecentForms(currentId: string | undefined) {
  const [forms, setForms] = React.useState<FormSummary[]>([]);
  React.useEffect(() => {
    let cancelled = false;
    void currentId;
    const load = () =>
      api.forms
        .list()
        .then((list) => !cancelled && setForms(list.slice(0, 5)))
        .catch(() => undefined);
    void load();
    window.addEventListener(FORMS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(FORMS_CHANGED_EVENT, load);
    };
  }, [currentId]);
  return forms;
}

type SidebarModalKey = "assets" | "people";

function AssetsModalContent() {
  return <AssetsLibrary compact />;
}

function ContactsModalContent() {
  return <PeopleManager />;
}

const sidebarModalRegistry: Record<
  SidebarModalKey,
  {
    title: string;
    description: string;
    Content: React.ComponentType;
  }
> = {
  assets: {
    title: "Assets",
    description: "Logos, images, videos and documents you reuse across forms.",
    Content: AssetsModalContent,
  },
  people: {
    title: "People",
    description:
      "Collaborators who build forms with you, and contacts who can open forms shared with Contacts.",
    Content: ContactsModalContent,
  },
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const params = useParams<{ id?: string }>();
  const { user, signOut } = useAuth();
  const recentForms = useRecentForms(params.id);
  const { loadState } = useFormWorkspace();
  const navSecondary = [
    { title: "All forms", url: "/dashboard", icon: IconLayoutGrid },
    ...(params.id
      ? [
          {
            title: "Settings",
            url: `/dashboard/${params.id}/settings`,
            icon: IconSettings,
          },
        ]
      : []),
    { title: "Get Help", url: "/docs", icon: IconHelp },
  ];
  const [activeModal, setActiveModal] = React.useState<SidebarModalKey | null>(
    null,
  );
  const activeModalConfig = activeModal
    ? sidebarModalRegistry[activeModal]
    : null;

  return (
    <>
      <Sidebar
        collapsible="offcanvas"
        className="border-0 group-data-[side=left]:border-0 group-data-[side=right]:border-0"
        style={
          {
            "--sidebar": "transparent",
            "--sidebar-border": "transparent",
          } as React.CSSProperties
        }
        {...props}
      >
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                className="data-[slot=sidebar-menu-button]:!p-2.5 my-2"
              >
                <Link href="/">
                  <span className="text-3xl  !font-[TurretRoad]">
                    Survay Go
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <ScrollArea
          className="flex flex-1 h-[500px] pr-2 w-full overflow-x-hidden"
          // Radix sizes its content as a table, so long names make the list
          // wider than the sidebar and selecting an item scrolls it sideways.
          // Block layout keeps it to the sidebar width.
          viewportClassName="[&>div]:!block"
        >
          <SidebarContent className="overflow-visible">
            <NavMain
              items={navMainItems}
              showPages={loadState === "ready"}
              onItemSelect={(item) => {
                const key = item.title.toLowerCase();
                if (key === "assets") {
                  setActiveModal("assets");
                  return true;
                }
                if (key === "people" || key === "contacts") {
                  setActiveModal("people");
                  return true;
                }
                return false;
              }}
            />
            <NavDocuments
              items={recentForms.map((form) => ({
                name: form.title,
                url: `/dashboard/${form.id}/editor`,
                active: form.id === params.id,
              }))}
            />
            <NavSecondary items={navSecondary} className="mt-auto" />
          </SidebarContent>
        </ScrollArea>
        <SidebarFooter>
          {user ? (
            <NavUser
              user={{
                name: user.name,
                email: user.email,
                avatar: user.avatarUrl,
              }}
              onSignOut={signOut}
            />
          ) : null}
        </SidebarFooter>
      </Sidebar>

      <Dialog
        open={activeModal !== null}
        onOpenChange={(open) => !open && setActiveModal(null)}
      >
        <DialogContent className="flex h-[min(86vh,820px)] flex-col gap-0 sm:max-w-5xl">
          <DialogHeader className="mb-4 shrink-0 pr-8">
            <DialogTitle className="text-2xl">
              {activeModalConfig?.title}
            </DialogTitle>
            <DialogDescription>
              {activeModalConfig?.description}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            {activeModalConfig ? <activeModalConfig.Content /> : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
