import { db } from "@/lib/db";
import {
  createContactSchema,
  type CreateContactInput,
  updateContactSchema,
  type UpdateContactInput,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

export async function createContact(input: CreateContactInput) {
  const parsed = createContactSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const contact = await db.contact.create({
    data: {
      tenantId,
      ...parsed.data,
    },
  });

  return actionOk(contact);
}

export async function updateContact(id: string, input: UpdateContactInput) {
  const parsed = updateContactSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await db.contact.findFirst({ where: { id, tenantId } });

  if (!existing) {
    return actionError({ error: "Contact not found.", code: "NOT_FOUND" });
  }

  const contact = await db.contact.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(contact);
}
