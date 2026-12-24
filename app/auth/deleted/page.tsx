import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function AccountDeletedPage() {
  return (
    <EmptyState
      titleAs="h1"
      illustration="account-deleted"
      title={<span className="text-[30px]">Your account is deleted</span>}
      actions={
        <Button variant="dark" size="lg" asChild>
          <Link href="/">Go to the home page</Link>
        </Button>
      }
    >
      Your forms and responses are gone, and their links no longer work. You can
      start again any time.
    </EmptyState>
  );
}
