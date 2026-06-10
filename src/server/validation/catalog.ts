import { ResourceType } from "@prisma/client";
import { z } from "zod";

import { idSchema, moneySchema, optionalTextSchema } from "./shared";

const activeFlagSchema = z.boolean().default(true);

export const spaceSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  capacity: z.number().int().positive().optional(),
  baseHourlyPrice: moneySchema,
  description: optionalTextSchema,
  isActive: activeFlagSchema,
});

export const updateSpaceSchema = spaceSchema.partial();

export const resourceSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  type: z.enum(ResourceType),
  quantity: z.number().int().positive().default(1),
  unitPrice: moneySchema.default(0),
  description: optionalTextSchema,
  isActive: activeFlagSchema,
});

export const updateResourceSchema = resourceSchema.partial();

export const packageSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  durationMinutes: z.number().int().positive(),
  basePrice: moneySchema,
  description: optionalTextSchema,
  defaultSpaceId: idSchema.optional(),
  isActive: activeFlagSchema,
});

export const updatePackageSchema = packageSchema.partial();

export const addOnSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  price: moneySchema,
  description: optionalTextSchema,
  linkedResourceId: idSchema.optional(),
  isActive: activeFlagSchema,
});

export const updateAddOnSchema = addOnSchema.partial();

export type SpaceInput = z.input<typeof spaceSchema>;
export type UpdateSpaceInput = z.input<typeof updateSpaceSchema>;
export type ResourceInput = z.input<typeof resourceSchema>;
export type UpdateResourceInput = z.input<typeof updateResourceSchema>;
export type PackageInput = z.input<typeof packageSchema>;
export type UpdatePackageInput = z.input<typeof updatePackageSchema>;
export type AddOnInput = z.input<typeof addOnSchema>;
export type UpdateAddOnInput = z.input<typeof updateAddOnSchema>;
