import type { LucideIcon } from "lucide-react";
import {
  Building2,
  CreditCard,
  FilePlus2,
  FileText,
  Globe2,
  LayoutDashboard,
  Palette,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ANNUAL_DISCOUNT, PLAN_LIMITS, PLAN_NAMES, PRO_PRICE_USD } from "@/config/plans";

/** App-wide copy and navigation. Edit here instead of inside components. */
export const siteConfig = {
  name: "PromptToInvoice",
  tagline: "AI-powered invoicing",
  description:
    "Describe the work you did in plain language and get a polished, ready-to-send invoice in seconds.",
  credit: "Riveen_Official",
  marketingNav: [
    { label: "Features", href: "/#features" },
    { label: "Pricing", href: "/#pricing" },
  ],
  footerLinks: [] as Array<{ label: string; href: string }>,
} as const;

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Also mark active for these path prefixes. */
  match?: string[];
}

export const appNav: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: LayoutDashboard },
  { label: "Invoices", href: "/app/invoices", icon: FileText, match: ["/app/invoices/"] },
  { label: "Create Invoice", href: "/app/invoices/new", icon: FilePlus2 },
  { label: "Business Profile", href: "/app/business", icon: Building2 },
  { label: "Billing", href: "/app/billing", icon: CreditCard },
];

export interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
}

export const features: Feature[] = [
  {
    title: "AI invoice drafting",
    description:
      "Paste a plain-language description of your work. The AI extracts the client, line items, tax and due date into a draft you can review.",
    icon: Sparkles,
  },
  {
    title: "Your brand on every invoice",
    description:
      "Save your business details, logo, stamp and signature once. They're applied to every invoice automatically.",
    icon: Palette,
  },
  {
    title: "USD & EUR built in",
    description: "Bill clients in the US and Europe with correct currency formatting and tax handling.",
    icon: Globe2,
  },
  {
    title: "Print-ready PDFs",
    description: "A clean A4 layout that prints or saves to PDF straight from your browser.",
    icon: Printer,
  },
  {
    title: "Track what you're owed",
    description: "See paid, unpaid and overdue totals at a glance on your dashboard.",
    icon: LayoutDashboard,
  },
  {
    title: "Private & secure",
    description: "Secure sign-in, and every invoice and profile is scoped to your account only.",
    icon: ShieldCheck,
  },
];

export interface PricingPlan {
  name: string;
  audience: string;
  /** Monthly price in USD; null = custom pricing. */
  monthlyPrice: number | null;
  features: string[];
  cta: string;
  /**
   * Where the button goes. "upgrade" sends the visitor to /app/billing with the
   * chosen interval (via sign-in if needed). null = not available yet.
   */
  href: string | "upgrade" | null;
  highlighted?: boolean;
}

const free = PLAN_LIMITS.free;
const pro = PLAN_LIMITS.pro;

/** Plans from the product doc. Only Starter and Professional are sold today. */
export const pricingPlans: PricingPlan[] = [
  {
    name: PLAN_NAMES.free,
    audience: "Freelancers & solo founders",
    monthlyPrice: 0,
    features: [
      `${free.invoicesPerMonth} invoices / month`,
      `${free.aiPerMonth} AI drafts / month`,
      "1 business profile",
      "USD & EUR, dashboard, print & PDF",
    ],
    cta: "Start free",
    href: "/signup",
  },
  {
    name: PLAN_NAMES.pro,
    audience: "Growing small businesses",
    monthlyPrice: PRO_PRICE_USD.month,
    features: ["Unlimited invoices", `${pro.aiPerMonth} AI drafts / month`, "Everything in Starter", "Cancel anytime"],
    cta: "Get Professional",
    href: "upgrade",
    highlighted: true,
  },
  {
    name: "Business",
    audience: "Agencies & multi-client teams",
    monthlyPrice: 39,
    features: ["Multiple business profiles", "Team seats", "Priority support", "Advanced reporting"],
    cta: "Coming soon",
    href: null,
  },
  {
    name: "Enterprise",
    audience: "High-volume organizations",
    monthlyPrice: null,
    features: ["API access", "Custom integrations", "SLA", "Dedicated onboarding"],
    cta: "Coming soon",
    href: null,
  },
];

export { ANNUAL_DISCOUNT };
