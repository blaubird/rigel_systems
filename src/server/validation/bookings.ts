import { BookingStatus, DepositStatus } from "@prisma/client";
import { z } from "zod";

import { moneySchema, optionalTextSchema, validateDateRange } from "./shared";

export const bookingResourceInputSchema = z.object({
  resourceId: z.string().min(1),
  quantity: z.number().int().positive(),
  price: moneySchema.default(0),
});

export const bookingAddOnInputSchema = z.object({
  addOnId: z.string().min(1),
  quantity: z.number().int().positive(),
  price: moneySchema.default(0),
});

const bookingBaseSchema = z.object({
  contactId: z.string().min(1).optional(),
  leadId: z.string().min(1).optional(),
  spaceId: z.string().min(1),
  packageId: z.string().min(1).optional(),
  startAt: z.date(),
  endAt: z.date(),
  totalPrice: moneySchema,
  depositAmount: moneySchema.default(0),
  depositStatus: z
    .enum(DepositStatus)
    .default(DepositStatus.NOT_REQUESTED),
  status: z.enum(BookingStatus).default(BookingStatus.DRAFT),
  notes: optionalTextSchema,
  resources: z.array(bookingResourceInputSchema).default([]),
  addOns: z.array(bookingAddOnInputSchema).default([]),
});

export const createBookingSchema = bookingBaseSchema
  .refine((input) => validateDateRange(input.startAt, input.endAt), {
    path: ["endAt"],
    message: "endAt must be after startAt.",
  });

export const updateBookingSchema = bookingBaseSchema.partial().superRefine(
  (input, context) => {
    if (input.startAt && input.endAt && !validateDateRange(input.startAt, input.endAt)) {
      context.addIssue({
        code: "custom",
        path: ["endAt"],
        message: "endAt must be after startAt.",
      });
    }
  }
);

export const convertLeadToBookingDraftSchema = z.object({
  contactId: z.string().min(1).optional(),
  spaceId: z.string().min(1),
  packageId: z.string().min(1).optional(),
  startAt: z.date().optional(),
  endAt: z.date().optional(),
  totalPrice: moneySchema.default(0),
  notes: optionalTextSchema,
});

export type CreateBookingInput = z.input<typeof createBookingSchema>;
export type UpdateBookingInput = z.input<typeof updateBookingSchema>;
export type ConvertLeadToBookingDraftInput = z.input<
  typeof convertLeadToBookingDraftSchema
>;
