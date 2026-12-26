export interface InquiryPayload {
  name: string;
  email: string;
  service: string;
  demoLink: string;
  budget: string;
  notes: string;
  honeypot: string;
}

export interface ValidationResult {
  ok: boolean;
  isSpam: boolean;
  errors: Partial<Record<keyof InquiryPayload, string>>;
  sanitized: Omit<InquiryPayload, 'honeypot'>;
}

export const SERVICE_SCOPES = [
  'Full Record Production',
  'Demo-to-Master Finishing',
  'Mixing & Vocal Production',
  'Custom Score & Sonic Design',
  'Exploratory Listening Call',
] as const;

export const BUDGET_OPTIONS = [
  'Prefer to discuss',
  'Under ₹25k / indie single',
  '₹25k – ₹60k / full production',
  '₹60k+ / EP or score',
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shared client + server validation helper.
 * v2 handoff: import `validateInquiry` inside an Astro Server Action or API route
 * (e.g. src/pages/api/book.ts after adding an SSR adapter) to send via Resend/Postmark.
 */
export function validateInquiry(input: InquiryPayload): ValidationResult {
  const honeypot = input.honeypot.trim();
  if (honeypot.length > 0) {
    return {
      ok: true,
      isSpam: true,
      errors: {},
      sanitized: { name: '', email: '', service: '', demoLink: '', budget: '', notes: '' },
    };
  }

  const name = input.name.trim();
  const email = input.email.trim();
  const service = input.service.trim();
  const demoLink = input.demoLink.trim();
  const budget = input.budget.trim();
  const notes = input.notes.trim();

  const errors: Partial<Record<keyof InquiryPayload, string>> = {};

  if (name.length < 2) {
    errors.name = 'Please share your name or artist alias.';
  }

  if (!EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address so we can reply.';
  }

  if (!service) {
    errors.service = 'Choose the closest service scope.';
  }

  if (demoLink.length > 0) {
    try {
      const parsed = new URL(demoLink);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        errors.demoLink = 'Use a full http(s) link for your demo or reference.';
      }
    } catch {
      errors.demoLink = 'Use a full link starting with https:// (or leave blank).';
    }
  }

  if (notes.length < 12) {
    errors.notes = 'Add a short line on timing, mood, or where the track sits right now.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    isSpam: false,
    errors,
    sanitized: { name, email, service, demoLink, budget, notes },
  };
}

/**
 * Clean submission stub for static v0.5 builds.
 * Swap the body with `fetch('/api/book', { method: 'POST', ... })` once an adapter is wired in v2.
 */
export async function submitInquiryStub(
  sanitized: Omit<InquiryPayload, 'honeypot'>
): Promise<{ ok: true; referenceId: string; receivedAt: string }> {
  await new Promise((resolve) => setTimeout(resolve, 260));
  const code = Math.abs(
    Array.from(`${sanitized.email}:${Date.now()}`).reduce(
      (acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0,
      7
    )
  )
    .toString(36)
    .slice(0, 6)
    .toUpperCase();

  return {
    ok: true,
    referenceId: `MND-${code}`,
    receivedAt: new Date().toISOString(),
  };
}
