export interface BusinessProfile {
  id: string;
  ownerId: string;
  businessName: string;
  email: string;
  address: string;
  phone: string;
  taxId: string;
  logoUrl: string | null;
  stampUrl: string | null;
  signatureUrl: string | null;
  signatureOwnerName: string;
  signatureOwnerTitle: string;
  defaultTaxPercent: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

/** Editable fields. Image values are data: URLs, or null to clear. */
export type BusinessProfileInput = Omit<BusinessProfile, "id" | "ownerId" | "createdAt" | "updatedAt">;
