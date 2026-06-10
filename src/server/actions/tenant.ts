import { db } from "@/lib/db";
import {
  type UpdateTenantSettingsInput,
  updateTenantSettingsSchema,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionOk, validationError } from "./result";

export async function updateTenantSettings(input: UpdateTenantSettingsInput) {
  const parsed = updateTenantSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const tenant = await db.tenant.update({
    where: { id: tenantId },
    data: parsed.data,
  });

  return actionOk(tenant);
}
