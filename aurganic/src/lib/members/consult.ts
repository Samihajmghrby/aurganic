import type { ConsultReason, Locale, Sex } from "@/lib/planner";
import type { MemberForm } from "./rows";

export type ConsultStatus = "new" | "contacted" | "booked" | "closed";
export type ConsultFieldError = "name" | "phone" | "email" | "consent";

export interface ConsultInput {
  name: string;
  phone: string;
  email: string;
  message: string;
  consent: boolean;
}

/** What the dietitian sees about the member's answers. */
export interface ConsultProfile {
  sex: Sex;
  age: string;
  heightCm: string;
  weightKg: string;
  goal: MemberForm["goal"];
  safety: MemberForm["safety"];
}

export interface ConsultRequestRow {
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  locale: Locale;
  template_id: string;
  reasons: ConsultReason[];
  profile: ConsultProfile;
  consent: true;
}

export interface ConsultRequestRecord extends ConsultRequestRow {
  id: number;
  created_at: string;
  status: ConsultStatus;
  staff_note: string | null;
  updated_at: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks the form and builds the row to store, or lists what needs fixing. */
export function buildConsultRequest(
  input: ConsultInput,
  context: { form: MemberForm; sex: Sex; locale: Locale; templateId: string; reasons: ConsultReason[] },
): { ok: true; row: ConsultRequestRow } | { ok: false; errors: ConsultFieldError[] } {
  const name = input.name.trim();
  const phone = input.phone.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  const errors: ConsultFieldError[] = [];
  if (!name || name.length > 120) errors.push("name");
  if (phone.replace(/\D/g, "").length < 6 || phone.length > 40) errors.push("phone");
  if (email && (!EMAIL.test(email) || email.length > 200)) errors.push("email");
  if (!input.consent) errors.push("consent");
  if (errors.length) return { ok: false, errors };
  const { form } = context;
  return {
    ok: true,
    row: {
      name,
      phone,
      email: email || null,
      message: message ? message.slice(0, 2000) : null,
      locale: context.locale,
      template_id: context.templateId,
      reasons: context.reasons,
      profile: { sex: context.sex, age: form.age, heightCm: form.height, weightKg: form.weight, goal: form.goal, safety: form.safety },
      consent: true,
    },
  };
}

/** A wa.me link for a phone number written in any format, or null if it has too few digits. */
export function whatsappLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return digits.length >= 8 ? `https://wa.me/${digits}` : null;
}
