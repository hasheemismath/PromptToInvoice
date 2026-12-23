import type { Metadata } from "next";
import { BusinessProfilePage } from "@/components/business-profile/business-profile-form";

export const metadata: Metadata = { title: "Business profile" };

export default function BusinessPage() {
  return <BusinessProfilePage />;
}
