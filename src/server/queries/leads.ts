import type { LeadSource, LeadStatus } from "@prisma/client";

import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listLeads(params: {
  status?: LeadStatus;
  source?: LeadSource;
  search?: string;
  limit?: number;
} = {}) {
  const tenantId = await getDemoTenantId();
  const limit = Math.min(params.limit ?? 50, 100);

  return db.lead.findMany({
    where: {
      tenantId,
      status: params.status,
      source: params.source,
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: "insensitive" } },
              { email: { contains: params.search, mode: "insensitive" } },
              { phone: { contains: params.search, mode: "insensitive" } },
              {
                requestedService: {
                  contains: params.search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    },
    include: {
      contact: true,
      stage: true,
    },
    orderBy: [{ nextActionAt: "asc" }, { createdAt: "desc" }],
    take: limit,
  });
}

export async function getLeadById(id: string) {
  const tenantId = await getDemoTenantId();

  return db.lead.findFirst({
    where: { id, tenantId },
    include: {
      contact: true,
      stage: true,
      bookings: true,
      notesList: { orderBy: { createdAt: "desc" } },
      activities: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function listPipelineStages() {
  const tenantId = await getDemoTenantId();

  return db.pipelineStage.findMany({
    where: { tenantId },
    orderBy: { sortOrder: "asc" },
  });
}
