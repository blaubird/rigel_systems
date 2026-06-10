import { z } from "zod";

import { optionalTextSchema } from "./shared";

export const createContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: optionalTextSchema,
  phone: optionalTextSchema,
  socialHandle: optionalTextSchema,
  tags: z.array(z.string().trim().min(1)).default([]),
  notes: optionalTextSchema,
});

export const updateContactSchema = createContactSchema.partial();

export type CreateContactInput = z.input<typeof createContactSchema>;
export type UpdateContactInput = z.input<typeof updateContactSchema>;
