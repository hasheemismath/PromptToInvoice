import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface PartyValue {
  name: string;
  email: string;
  address: string;
  phone: string;
  taxId?: string;
}

interface PartyFieldsProps {
  value: PartyValue;
  onChange: (patch: Partial<PartyValue>) => void;
  nameLabel: string;
  nameRequired?: boolean;
  nameError?: string;
  showTaxId?: boolean;
}

/** Name / email / phone / address (+ optional tax id) for either side of the invoice. */
export function PartyFields({ value, onChange, nameLabel, nameRequired, nameError, showTaxId }: PartyFieldsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={nameLabel} required={nameRequired} error={nameError} className="sm:col-span-2">
        <Input value={value.name} onChange={(e) => onChange({ name: e.target.value })} autoComplete="organization" />
      </Field>
      <Field label="Email">
        <Input type="email" value={value.email} onChange={(e) => onChange({ email: e.target.value })} autoComplete="email" />
      </Field>
      <Field label="Phone">
        <Input type="tel" value={value.phone} onChange={(e) => onChange({ phone: e.target.value })} autoComplete="tel" />
      </Field>
      <Field label="Address" className="sm:col-span-2">
        <Textarea rows={2} value={value.address} onChange={(e) => onChange({ address: e.target.value })} />
      </Field>
      {showTaxId && (
        <Field label="Tax / VAT ID" className="sm:col-span-2">
          <Input value={value.taxId ?? ""} onChange={(e) => onChange({ taxId: e.target.value })} />
        </Field>
      )}
    </div>
  );
}
