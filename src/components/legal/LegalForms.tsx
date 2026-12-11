"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/auth/Field";
import { FormMessage } from "@/components/dashboard/FormMessage";
import type { FormState } from "@/lib/form-state";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;
const input =
  "w-full rounded-control border border-line bg-card px-3 py-2 text-sm focus:border-emerald focus:outline-none";

export function CreateDocumentForm({ action: serverAction }: { action: Action }) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field
        label="Address (lowercase-with-hyphens)"
        name="slug"
        placeholder="website-disclaimer"
        required
      />
      <Field label="Title" name="title" required />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="internal" className="h-4 w-4 accent-emerald" />
        Internal document (never shown publicly)
      </label>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Create document</SubmitButton>
    </form>
  );
}

export function DraftForm({
  action: serverAction,
  content,
  summary,
}: {
  action: Action;
  content: string;
  summary: string | null;
}) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <label htmlFor="content" className="text-sm font-medium">
        Text (headings with #, lists with - or 1.)
      </label>
      <textarea
        id="content"
        name="content"
        rows={14}
        defaultValue={content}
        className={`${input} font-mono`}
      />
      <div className="space-y-1.5">
        <label htmlFor="changeSummary" className="text-sm font-medium">
          What changed (optional)
        </label>
        <input
          id="changeSummary"
          name="changeSummary"
          defaultValue={summary ?? ""}
          className={input}
        />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Save draft</SubmitButton>
    </form>
  );
}

export function ActionButton({
  action: serverAction,
  label,
  primary,
}: {
  action: Action;
  label: string;
  primary?: boolean;
}) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <button
        disabled={pending}
        className={`rounded-control px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${primary ? "bg-navy text-white hover:bg-navy/90" : "border border-line bg-card text-ink hover:border-navy"}`}
      >
        {pending ? "Please wait…" : label}
      </button>
      <FormMessage state={state} />
    </form>
  );
}

export function ReviewForm({ action: serverAction }: { action: Action }) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <input
        name="reviewerName"
        placeholder="Qualified reviewer (counsel) name"
        aria-label="Reviewer name"
        className={input}
      />
      <input
        name="reviewReference"
        placeholder="Review reference (opinion date or matter no.)"
        aria-label="Review reference"
        className={input}
      />
      <input
        name="note"
        placeholder="Reason (required when returning to draft)"
        aria-label="Reason for returning"
        className={input}
      />
      <div className="flex flex-wrap gap-2">
        <button
          name="decision"
          value="APPROVE"
          disabled={pending}
          className="rounded-control bg-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy/90 disabled:opacity-60"
        >
          Record approval
        </button>
        <button
          name="decision"
          value="RETURN"
          disabled={pending}
          className="rounded-control border border-line bg-card px-4 py-2 text-sm font-semibold transition hover:border-navy disabled:opacity-60"
        >
          Return to draft
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function PublishForm({ action: serverAction }: { action: Action }) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <Field label="Effective date" name="effectiveDate" type="date" required />
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Publish</SubmitButton>
    </form>
  );
}
