import { db } from "@/lib/db";

import { getDemoTenantId } from "./tenant";

export async function listContacts(params: {
  search?: string;
  limit?: number;
} = {}) {
  const tenantId = await getDemoTenantId();
  const limit = Math.min(params.limit ?? 50, 100);

  return db.contact.findMany({
    where: {
      tenantId,
      ...(params.search
        ? {
            OR: [
              { name: { contains: params.search, mode: "insensitive" } },
              { email: { contains: params.search, mode: "insensitive" } },
              { phone: { contains: params.search, mode: "insensitive" } },
              {
                socialHandle: {
                  contains: params.search,
                  mode: "insensitive",
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getContactById(id: string) {
  const tenantId = await getDemoTenantId();

  return db.contact.findFirst({
    where: { id, tenantId },
    include: {
      leads: { orderBy: { createdAt: "desc" } },
      bookings: { orderBy: { startAt: "desc" } },
      notesList: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function getContactTimeline(contactId: string) {
  const tenantId = await getDemoTenantId();

  return db.activity.findMany({
    where: { tenantId, contactId },
    orderBy: { createdAt: "desc" },
  });
}
