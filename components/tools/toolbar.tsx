import { IconCirclePlus2 } from "@tabler/icons-react";
import {
  ArrowUp,
  Check,
  ChevronsUpDown,
  Copy,
  HandIcon,
  MessageCircle,
  MousePointer2,
  Search,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/contexts/app";
import { useFormBuilderActions } from "@/hooks/use-form-builder-actions";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  ElementPickerGrid,
  ElementPickerMenu,
} from "../form/element-picker-menu";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { ScrollArea } from "../ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

const FloatingToolBar = () => {
  const {
    cursorMode,
    setCursorMode,
    formPages,
    setCurrentPageId,
    setSelectedElementId,
    setRightPanelTab,
    commentPlacementActive,
    setCommentPlacementActive,
  } = useApp();
  const { addElementToCurrentPage } = useFormBuilderActions();
  const isPhone = useIsMobile();
  const [addOpen, setAddOpen] = useState(false);
  const currentPageId = useApp((s) => s.currentPageId);
  const currentPageName =
    formPages.find((page) => page.id === currentPageId)?.alias ?? "this page";
  const [activePanel, setActivePanel] = useState<"search" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  const formId = useMemo(() => {
    const matched = pathname.match(/\/dashboard\/([^/]+)/);
    return matched?.[1] ?? null;
  }, [pathname]);

  const routeItems = useMemo(
    () =>
      formId
        ? [
            {
              label: "Editor",
              description: "Design your form",
              href: `/dashboard/${formId}/editor`,
            },
            {
              label: "Responses",
              description: "View submitted entries",
              href: `/dashboard/${formId}/responses`,
            },
            {
              label: "Settings",
              description: "Configure behavior and webhooks",
              href: `/dashboard/${formId}/settings`,
            },
          ]
        : [],
    [formId],
  );

  const searchableElements = useMemo(
    () =>
      formPages.flatMap((page) =>
        page.elements.map((element) => {
          const searchParts = [
            element.alias,
            element.title,
            element.description,
            "label" in element ? element.label : "",
            "placeholder" in element ? element.placeholder : "",
            "options" in element && Array.isArray(element.options)
              ? element.options.join(" ")
              : "",
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return {
            pageId: page.id,
            pageAlias: page.alias,
            pageOrder: page.order,
            elementId: element.id,
            elementType: element.type,
            elementAlias: element.alias,
            elementTitle: element.title,
            searchParts,
          };
        }),
      ),
    [formPages],
  );

  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return searchableElements.slice(0, 30);
    return searchableElements
      .filter((entry) => entry.searchParts.includes(query))
      .slice(0, 50);
  }, [searchQuery, searchableElements]);

  useEffect(() => {
    if (activePanel !== "search") return;
    const timeout = window.setTimeout(
      () => searchInputRef.current?.focus(),
      20,
    );
    return () => window.clearTimeout(timeout);
  }, [activePanel]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditable) return;

      const key = event.key.toLowerCase();
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      if ((event.ctrlKey || event.metaKey) && key === "f") {
        event.preventDefault();
        setActivePanel("search");
        return;
      }
      // Leave browser/OS shortcuts such as Cmd+V or Cmd+H alone.
      if (hasModifier) return;
      if (key === "v") {
        event.preventDefault();
        setCursorMode("select");
        return;
      }
      if (key === "h") {
        event.preventDefault();
        setCursorMode("pan");
        return;
      }
      if (key === "escape" && commentPlacementActive) {
        event.preventDefault();
        setCommentPlacementActive(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCursorMode, commentPlacementActive, setCommentPlacementActive]);

  const handlePickSearchResult = (pageId: string, elementId: string) => {
    setCurrentPageId(pageId);
    setSelectedElementId(elementId);
    setRightPanelTab("properties");
    setActivePanel(null);
  };

  const handleNavigate = (href: string) => {
    router.push(href);
    setActivePanel(null);
  };

  // Built on click (not during render) so server and client markup match.
  const handleCopyPreviewLink = async () => {
    if (!formId) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/forms/${formId}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  };

  const handleInvite = () => {
    if (!inviteEmail.trim()) return;
    setInviteEmail("");
    setShowInviteForm(false);
  };

  return (
    <Sheet
      open={activePanel !== null}
      onOpenChange={(open) => !open && setActivePanel(null)}
    >
      <div className="flex items-center justify-center absolute bottom-10 px-1 left-1/2 -translate-x-1/2 bg-background text-foreground w-fit h-[50px] rounded-xl shadow-md border-[0.5px] z-50">
        <div className="flex items-center justify-center gap-1 sm:gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => setCursorMode("select")}
                variant={cursorMode !== "select" ? "ghost" : "secondary"}
                size={"icon"}
                className="h-[40px] w-[42px] sm:w-[50px]"
                aria-label="Pointer tool"
              >
                <MousePointer2 className="!size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Pointer (V)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => setCursorMode("pan")}
                variant={cursorMode !== "pan" ? "ghost" : "secondary"}
                size={"icon"}
                className="h-[40px] w-[42px] sm:w-[50px]"
                aria-label="Hand tool"
              >
                <HandIcon className="!size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Hand / Grab (H)</TooltipContent>
          </Tooltip>

          {isPhone ? (
            <Button
              size={"icon"}
              variant={"ghost"}
              className="h-[40px] w-[48px]"
              aria-label="Add element"
              onClick={() => setAddOpen(true)}
            >
              <IconCirclePlus2 className="!size-5" />
            </Button>
          ) : (
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger asChild>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size={"icon"}
                      variant={"ghost"}
                      className="h-[40px] w-[48px] sm:w-[60px]"
                      aria-label="Add element"
                    >
                      <IconCirclePlus2 className="!size-5" />
                    </Button>
                  </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="top">Add element</TooltipContent>
              </Tooltip>
              <DropdownMenuContent
                side="top"
                align="center"
                className="min-w-[340px] w-[340px] p-2"
              >
                <ElementPickerMenu
                  listClassName="h-[300px]"
                  onPick={addElementToCurrentPage}
                />
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant={commentPlacementActive ? "secondary" : "ghost"}
                size={"icon"}
                className="h-[40px] w-[42px] sm:w-[50px]"
                aria-label="Comment mode"
                aria-pressed={commentPlacementActive}
                onClick={() =>
                  setCommentPlacementActive(!commentPlacementActive)
                }
              >
                <MessageCircle className="!size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Comment mode (Esc)</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={() => setActivePanel("search")}
                variant={"ghost"}
                size={"icon"}
                className="h-[40px] w-[42px] sm:w-[50px]"
                aria-label="Search elements"
              >
                <Search className="!size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Search (Ctrl/Cmd + F)</TooltipContent>
          </Tooltip>

          <div className="h-8 w-px bg-sidebar-border" />

          <Popover>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <Button
                    variant={"default"}
                    size={"icon"}
                    className="h-[40px] w-[84px] rounded-lg text-white sm:w-[100px]"
                  >
                    Share
                    <ChevronsUpDown size={14} />
                  </Button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">Share</TooltipContent>
            </Tooltip>
            <PopoverContent
              side="top"
              align="center"
              className="w-[260px] rounded-2xl p-0 border shadow-md overflow-hidden"
            >
              <div className="divide-y">
                <button
                  type="button"
                  className="w-full px-4 py-3 text-sm text-left hover:bg-muted/50 transition-colors flex items-center justify-between"
                  onClick={handleCopyPreviewLink}
                  disabled={!formId}
                >
                  <span>Copy link</span>
                  {copied ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  className="w-full px-4 py-3 text-sm text-left hover:bg-muted/50 transition-colors"
                  onClick={() => setShowInviteForm((prev) => !prev)}
                >
                  Invite
                </button>
              </div>
              {showInviteForm ? (
                <div className="border-t px-3 py-3">
                  <div className="flex items-center gap-2">
                    <Input
                      type="email"
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      placeholder="Email address"
                      aria-label="Invite email address"
                    />
                    <Button
                      type="button"
                      size="icon"
                      aria-label="Send invite"
                      onClick={handleInvite}
                      disabled={!inviteEmail.trim()}
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <SheetContent className="w-[420px] p-0 sm:max-w-[420px] h-full flex flex-col">
        <SheetHeader>
          <SheetTitle>Search elements</SheetTitle>
          <SheetDescription>
            Find elements quickly and navigate key form routes.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4 pt-1 space-y-3 flex-1 min-h-0 flex flex-col">
          <Input
            ref={searchInputRef}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search form elements..."
            aria-label="Search form elements"
          />
          <ScrollArea className="flex-1 min-h-0">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  Elements
                </p>
                <div className="space-y-1">
                  {filteredResults.length > 0 ? (
                    filteredResults.map((result) => (
                      <button
                        key={result.elementId}
                        type="button"
                        onClick={() =>
                          handlePickSearchResult(
                            result.pageId,
                            result.elementId,
                          )
                        }
                        className="w-full text-left px-2 py-2 rounded-md hover:bg-muted/60 transition-colors"
                      >
                        <p className="text-sm font-medium truncate">
                          {result.elementTitle ||
                            result.elementAlias ||
                            result.elementType}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          Page {result.pageOrder}: {result.pageAlias} -{" "}
                          {result.elementType}
                        </p>
                      </button>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground px-2 py-3">
                      No elements found for "{searchQuery}".
                    </p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">
                  Routes
                </p>
                <div className="space-y-1">
                  {routeItems.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => handleNavigate(item.href)}
                      className="w-full px-2 py-2 text-left rounded-md hover:bg-muted/60 transition-colors"
                    >
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      </SheetContent>
      {isPhone ? (
        <BottomSheet
          open={addOpen}
          onOpenChange={setAddOpen}
          title={`Add to ${currentPageName}`}
        >
          <ElementPickerGrid
            onPick={(type) => {
              addElementToCurrentPage(type);
              setAddOpen(false);
            }}
          />
        </BottomSheet>
      ) : null}
    </Sheet>
  );
};

export default FloatingToolBar;
