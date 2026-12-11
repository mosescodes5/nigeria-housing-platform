"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/auth/Field";
import {
  acceptPendingConsentsAction,
  grantMarketingAction,
  withdrawMarketingAction,
} from "@/modules/consent/actions";
import { FormMessage } from "./FormMessage";

export function ReConsentForm({
  pending,
}: {
  pending: { kind: string; label: string; slug: string; version: number }[];
}) {
  const [state, action, isPending] = useActionState(acceptPendingConsentsAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {pending.map((p) => (
        <label key={p.kind} className="flex items-start gap-3 text-sm text-muted">
          {/* Never pre-ticked. */}
          <input
            type="checkbox"
            name={`accept_${p.kind}`}
            className="mt-1 h-4 w-4 accent-emerald"
          />
          <span>
            I have read and accept the{" "}
            <a
              href={`/legal/${p.slug}`}
              target="_blank"
              rel="noreferrer"
              className="text-emerald underline-offset-4 hover:underline"
            >
              {p.label} (version {p.version})
            </a>
            .
          </span>
        </label>
      ))}
      <FormMessage state={state} />
      <SubmitButton pending={isPending}>Accept and continue</SubmitButton>
    </form>
  );
}

export function MarketingForm({ optedIn }: { optedIn: boolean }) {
  const [state, action, pending] = useActionState(
    optedIn ? withdrawMarketingAction : grantMarketingAction,
    undefined,
  );
  return (
    <form action={action} className="space-y-2">
      <button
        disabled={pending}
        className="rounded-control border border-line bg-card px-4 py-2 text-sm font-semibold transition hover:border-navy disabled:opacity-60"
      >
        {optedIn ? "Opt out of marketing messages" : "Opt in to marketing messages"}
      </button>
      <FormMessage state={state} />
    </form>
  );
}
