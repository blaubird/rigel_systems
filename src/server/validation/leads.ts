import { LeadSource, LeadStatus, LostReason } from "@prisma/client";
import { z } from "zod";

import { moneySchema, optionalTextSchema } from "./shared";

const leadBaseSchema = z.object({
  contactId: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Name is required."),
  email: optionalTextSchema,
  phone: optionalTextSchema,
  socialHandle: optionalTextSchema,
  source: z.enum(LeadSource),
  status: z.enum(LeadStatus).default(LeadStatus.NEW),
  stageId: z.string().min(1).optional(),
  requestedStart: z.date().optional(),
  requestedEnd: z.date().optional(),
  requestedService: optionalTextSchema,
  budget: moneySchema.optional(),
  notes: optionalTextSchema,
  nextActionAt: z.date().optional(),
  lostReason: z.enum(LostReason).optional(),
});

export const createLeadSchema = leadBaseSchema
  .superRefine((input, context) => {
    if (input.lostReason && input.status !== LeadStatus.LOST) {
      context.addIssue({
        code: "custom",
        path: ["lostReason"],
        message: "lostReason is only allowed when status is LOST.",
      });
    }
  });

export const updateLeadSchema = leadBaseSchema.partial().superRefine(
  (input, context) => {
    if (input.lostReason && input.status && input.status !== LeadStatus.LOST) {
      context.addIssue({
        code: "custom",
        path: ["lostReason"],
        message: "lostReason is only allowed when status is LOST.",
      });
    }
  }
);

export const updateLeadStatusSchema = z
  .object({
    status: z.enum(LeadStatus),
    lostReason: z.enum(LostReason).optional(),
  })
  .superRefine((input, context) => {
    if (input.lostReason && input.status !== LeadStatus.LOST) {
      context.addIssue({
        code: "custom",
        path: ["lostReason"],
        message: "lostReason is only allowed when status is LOST.",
      });
    }
  });

export type CreateLeadInput = z.input<typeof createLeadSchema>;
export type UpdateLeadInput = z.input<typeof updateLeadSchema>;
