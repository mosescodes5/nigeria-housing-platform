import { z } from "zod";

export const complaintSchema = z.object({
  subject: z.string().trim().min(5, "Use at least 5 characters").max(120),
  message: z.string().trim().min(20, "Please give at least 20 characters of detail").max(3000),
});

export const DATA_REQUEST_TYPES = [
  "ACCESS",
  "CORRECTION",
  "DELETION",
  "RESTRICTION",
  "OBJECTION",
  "PORTABILITY",
] as const;

export const dataRequestSchema = z.object({
  type: z.enum(DATA_REQUEST_TYPES, { errorMap: () => ({ message: "Choose a request type" }) }),
  details: z.string().trim().min(10, "Please give at least 10 characters").max(2000),
});

export const staffNoteSchema = z.string().trim().min(10, "Write at least 10 characters").max(1000);
