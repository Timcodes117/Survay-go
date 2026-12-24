import { notFound } from "next/navigation";
import { AccountScreen } from "@/components/account/account-screen";
import { isAccountSection } from "@/components/account/sections";

export default async function AccountSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isAccountSection(section)) notFound();
  return <AccountScreen section={section} />;
}
