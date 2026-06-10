import { z } from "zod";

export const updateTenantSettingsSchema = z.object({
  name: z.string().trim().min(1, "Studio name is required."),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required.")
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
});

export type UpdateTenantSettingsInput = z.input<
  typeof updateTenantSettingsSchema
>;
