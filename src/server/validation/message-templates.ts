import { TemplateType } from "@prisma/client";
import { z } from "zod";

export const messageTemplateSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  type: z.enum(TemplateType),
  body: z.string().trim().min(1, "Template body is required."),
  isActive: z.boolean().default(true),
});

export const updateMessageTemplateSchema = messageTemplateSchema.partial();

export type MessageTemplateInput = z.input<typeof messageTemplateSchema>;
export type UpdateMessageTemplateInput = z.input<
  typeof updateMessageTemplateSchema
>;
