"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/form-state";
import { FormMessage } from "./FormMessage";

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

export function RoleChangeForm({
  action: serverAction,
  roles,
  current,
}: {
  action: Action;
  roles: string[];
  current: string;
}) {
  const [state, action, pending] = useActionState(serverAction, undefined);
  const field =
    "rounded-control border border-line bg-card px-3 py-2 text-sm focus:border-emerald focus:outline-none";
  return (
    <form action={action} className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <select name="role" defaultValue={current} aria-label="New role" className={field}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0) + r.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <input
          name="note"
          placeholder="Reason (required)"
          aria-label="Reason for role change"
          className={`${field} min-w-60 flex-1`}
        />
        <button
          disabled={pending}
          className="rounded-control bg-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy/90 disabled:opacity-60"
        >
          Change role
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
