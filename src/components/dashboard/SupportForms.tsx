"use client";

import { useActionState } from "react";
import { Field, SubmitButton } from "@/components/auth/Field";
import { fileComplaintAction, fileDataRequestAction } from "@/modules/compliance/actions";
import { FormMessage } from "./FormMessage";

const area =
  "w-full rounded-control border border-line bg-card px-4 py-3 text-sm focus:border-emerald focus:outline-none";

export function ComplaintForm() {
  const [state, action, pending] = useActionState(fileComplaintAction, undefined);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3" noValidate>
      <Field label="Subject" name="subject" required errors={fe.subject} />
      <div className="space-y-1.5">
        <label htmlFor="complaint-message" className="text-sm font-medium">
          What happened?
        </label>
        <textarea id="complaint-message" name="message" rows={4} required className={area} />
        {fe.message?.[0] ? <p className="text-sm text-red-600">{fe.message[0]}</p> : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Submit complaint</SubmitButton>
    </form>
  );
}

const TYPES = [
  ["ACCESS", "Get a copy of my data"],
  ["CORRECTION", "Correct my data"],
  ["DELETION", "Delete my data"],
  ["RESTRICTION", "Restrict how my data is used"],
  ["OBJECTION", "Object to how my data is used"],
  ["PORTABILITY", "Receive my data in a portable format"],
];

export function DataRequestForm() {
  const [state, action, pending] = useActionState(fileDataRequestAction, undefined);
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-3" noValidate>
      <div className="space-y-1.5">
        <label htmlFor="dr-type" className="text-sm font-medium">
          Request type
        </label>
        <select id="dr-type" name="type" className={area}>
          {TYPES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        {fe.type?.[0] ? <p className="text-sm text-red-600">{fe.type[0]}</p> : null}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="dr-details" className="text-sm font-medium">
          Details
        </label>
        <textarea id="dr-details" name="details" rows={3} required className={area} />
        {fe.details?.[0] ? <p className="text-sm text-red-600">{fe.details[0]}</p> : null}
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending}>Submit request</SubmitButton>
    </form>
  );
}
