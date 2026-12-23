"use client";

import { useState } from "react";
import { Building2, Palette, PenLine, Save } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { PageSpinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { ImageUpload } from "@/components/shared/image-upload";
import { saveBusinessProfile } from "@/lib/api/business-profile";
import { errorMessage } from "@/lib/api/client";
import { useBusinessProfile } from "@/lib/hooks/use-business-profile";
import type { BusinessProfile, BusinessProfileInput } from "@/types/business-profile";

const EMPTY: BusinessProfileInput = {
  businessName: "",
  email: "",
  address: "",
  phone: "",
  taxId: "",
  logoUrl: null,
  stampUrl: null,
  signatureUrl: null,
  signatureOwnerName: "",
  signatureOwnerTitle: "",
  defaultTaxPercent: 0,
  notes: "",
};

function toInput(profile: BusinessProfile | null): BusinessProfileInput {
  if (!profile) return EMPTY;
  const { id: _id, ownerId: _o, createdAt: _c, updatedAt: _u, ...input } = profile;
  return input;
}

export function BusinessProfilePage() {
  const { data, error, isLoading, reload, setData } = useBusinessProfile();

  if (isLoading) return <PageSpinner label="Loading business profile…" />;
  if (error) {
    return (
      <Alert tone="danger" title="Couldn't load your business profile" action={<Button size="sm" variant="secondary" onClick={reload}>Retry</Button>}>
        {errorMessage(error)}
      </Alert>
    );
  }
  return (
    <BusinessProfileForm
      key={data?.updatedAt ?? "new"}
      initial={toInput(data ?? null)}
      isNew={!data}
      onSaved={(p) => setData(() => p)}
    />
  );
}

interface BusinessProfileFormProps {
  initial: BusinessProfileInput;
  isNew: boolean;
  onSaved: (profile: BusinessProfile) => void;
}

function BusinessProfileForm({ initial, isNew, onSaved }: BusinessProfileFormProps) {
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string>();

  const set = <K extends keyof BusinessProfileInput>(key: K, value: BusinessProfileInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  async function handleSave() {
    if (!form.businessName.trim()) {
      setNameError("Business name is required.");
      return;
    }
    setNameError(undefined);
    setSaving(true);
    try {
      const saved = await saveBusinessProfile(form);
      toast.success("Business profile saved");
      onSaved(saved);
    } catch (err) {
      toast.error("Couldn't save profile", errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void handleSave();
      }}
    >
      <PageHeader
        title="Business profile"
        description="These details are applied to every new invoice."
        actions={
          <Button type="submit" variant="gradient" leftIcon={<Save />} loading={saving} disabled={!dirty && !isNew}>
            {isNew ? "Create profile" : "Save changes"}
          </Button>
        }
      />

      {isNew && (
        <Alert tone="info" title="Welcome!">
          Add your business details once and they&apos;ll be filled in automatically on every invoice.
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader icon={<Building2 />} title="Business information" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Business name" required error={nameError} className="sm:col-span-2">
              <Input value={form.businessName} onChange={(e) => set("businessName", e.target.value)} autoComplete="organization" />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Phone">
              <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" />
            </Field>
            <Field label="Address" className="sm:col-span-2">
              <Textarea rows={3} value={form.address} onChange={(e) => set("address", e.target.value)} />
            </Field>
            <Field label="Tax / VAT ID">
              <Input value={form.taxId} onChange={(e) => set("taxId", e.target.value)} />
            </Field>
            <Field label="Default tax (%)" hint="Applied to new invoices">
              <Input
                type="number"
                inputMode="decimal"
                min={0}
                max={100}
                step="0.01"
                value={form.defaultTaxPercent}
                onChange={(e) => set("defaultTaxPercent", Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={<Palette />} title="Branding" />
          <CardBody>
            <ImageUpload label="Logo" value={form.logoUrl} onChange={(v) => set("logoUrl", v)} previewClassName="h-40" />
          </CardBody>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader icon={<PenLine />} title="Stamp & signature" description="Shown at the bottom of your invoices" />
          <CardBody className="grid gap-6 md:grid-cols-2">
            <ImageUpload label="Stamp" value={form.stampUrl} onChange={(v) => set("stampUrl", v)} />
            <ImageUpload label="Signature" value={form.signatureUrl} onChange={(v) => set("signatureUrl", v)} />
            <Field label="Signer name">
              <Input value={form.signatureOwnerName} onChange={(e) => set("signatureOwnerName", e.target.value)} />
            </Field>
            <Field label="Signer title" hint="e.g. Founder, Director">
              <Input value={form.signatureOwnerTitle} onChange={(e) => set("signatureOwnerTitle", e.target.value)} />
            </Field>
          </CardBody>
        </Card>
      </div>
    </form>
  );
}
