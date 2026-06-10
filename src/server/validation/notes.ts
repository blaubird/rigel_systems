import { z } from "zod";

export const createNoteSchema = z
  .object({
    contactId: z.string().min(1).optional(),
    leadId: z.string().min(1).optional(),
    bookingId: z.string().min(1).optional(),
    body: z.string().trim().min(1, "Note body is required."),
  })
  .refine((input) => input.contactId || input.leadId || input.bookingId, {
    message: "At least one note target is required.",
    path: ["contactId"],
  });

export type CreateNoteInput = z.input<typeof createNoteSchema>;
