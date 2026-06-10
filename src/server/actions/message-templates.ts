import { db } from "@/lib/db";
import {
  messageTemplateSchema,
  type MessageTemplateInput,
  type UpdateMessageTemplateInput,
  updateMessageTemplateSchema,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

export async function createMessageTemplate(input: MessageTemplateInput) {
  const parsed = messageTemplateSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const template = await db.messageTemplate.create({
    data: { tenantId, ...parsed.data },
  });

  return actionOk(template);
}

export async function updateMessageTemplate(
  id: string,
  input: UpdateMessageTemplateInput
) {
  const parsed = updateMessageTemplateSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await db.messageTemplate.findFirst({
    where: { id, tenantId },
  });

  if (!existing) {
    return actionError({
      error: "Message template not found.",
      code: "NOT_FOUND",
    });
  }

  const template = await db.messageTemplate.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(template);
}

export async function toggleMessageTemplateActive(
  id: string,
  isActive: boolean
) {
  return updateMessageTemplate(id, { isActive });
}
