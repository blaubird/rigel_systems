import { ActivityType, LeadStatus, type LostReason } from "@prisma/client";

import { db } from "@/lib/db";
import {
  createLeadSchema,
  type CreateLeadInput,
  updateLeadSchema,
  updateLeadStatusSchema,
  type UpdateLeadInput,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

export async function createLead(input: CreateLeadInput) {
  const parsed = createLeadSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const data = parsed.data;

  const lead = await db.lead.create({
    data: {
      tenantId,
      ...data,
      lostReason: data.status === LeadStatus.LOST ? data.lostReason : undefined,
    },
  });

  await db.activity.create({
    data: {
      tenantId,
      type: ActivityType.LEAD_CREATED,
      message: `Lead created: ${lead.name}`,
      leadId: lead.id,
      contactId: lead.contactId,
    },
  });

  return actionOk(lead);
}

export async function updateLead(id: string, input: UpdateLeadInput) {
  const parsed = updateLeadSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await db.lead.findFirst({ where: { id, tenantId } });

  if (!existing) {
    return actionError({ error: "Lead not found.", code: "NOT_FOUND" });
  }

  const data = parsed.data;
  const nextStatus = data.status ?? existing.status;
  const lead = await db.lead.update({
    where: { id },
    data: {
      ...data,
      lostReason:
        nextStatus === LeadStatus.LOST ? data.lostReason : null,
    },
  });

  await db.activity.create({
    data: {
      tenantId,
      type: ActivityType.LEAD_UPDATED,
      message: `Lead updated: ${lead.name}`,
      leadId: lead.id,
      contactId: lead.contactId,
    },
  });

  return actionOk(lead);
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus,
  lostReason?: LostReason
) {
  const parsed = updateLeadStatusSchema.safeParse({ status, lostReason });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await db.lead.findFirst({ where: { id, tenantId } });

  if (!existing) {
    return actionError({ error: "Lead not found.", code: "NOT_FOUND" });
  }

  const lead = await db.lead.update({
    where: { id },
    data: {
      status: parsed.data.status,
      lostReason:
        parsed.data.status === LeadStatus.LOST
          ? parsed.data.lostReason
          : null,
    },
  });

  await db.activity.create({
    data: {
      tenantId,
      type: ActivityType.LEAD_STATUS_CHANGED,
      message: `Lead status changed from ${existing.status} to ${lead.status}.`,
      leadId: lead.id,
      contactId: lead.contactId,
      metadata: {
        from: existing.status,
        to: lead.status,
        lostReason: lead.lostReason,
      },
    },
  });

  return actionOk(lead);
}

export async function deleteLead(id: string) {
  const tenantId = await getDemoTenantId();
  const existing = await db.lead.findFirst({ where: { id, tenantId } });

  if (!existing) {
    return actionError({ error: "Lead not found.", code: "NOT_FOUND" });
  }

  await db.lead.delete({ where: { id } });

  return actionOk({ id });
}
