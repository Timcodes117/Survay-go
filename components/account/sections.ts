import {
  Link2,
  type LucideIcon,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Zap,
} from "lucide-react";

export const ACCOUNT_SECTIONS = {
  profile: { label: "Profile", hint: "Name, photo and email", Icon: User },
  preferences: {
    label: "Preferences",
    hint: "Theme, defaults and emails",
    Icon: SlidersHorizontal,
  },
  connections: {
    label: "Connected accounts",
    hint: "Google Forms",
    Icon: Link2,
  },
  plan: {
    label: "Plan and credits",
    hint: "Limits and AI credits",
    Icon: Zap,
  },
  security: {
    label: "Security",
    hint: "Password and devices",
    Icon: ShieldCheck,
  },
} satisfies Record<string, { label: string; hint: string; Icon: LucideIcon }>;

export type AccountSection = keyof typeof ACCOUNT_SECTIONS;

export const ACCOUNT_SECTION_IDS = Object.keys(
  ACCOUNT_SECTIONS,
) as AccountSection[];

export const isAccountSection = (value: string): value is AccountSection =>
  value in ACCOUNT_SECTIONS;
