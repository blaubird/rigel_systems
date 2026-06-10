import { db } from "@/lib/db";
import {
  addOnSchema,
  packageSchema,
  resourceSchema,
  spaceSchema,
  type AddOnInput,
  type PackageInput,
  type ResourceInput,
  type SpaceInput,
  type UpdateAddOnInput,
  type UpdatePackageInput,
  type UpdateResourceInput,
  type UpdateSpaceInput,
  updateAddOnSchema,
  updatePackageSchema,
  updateResourceSchema,
  updateSpaceSchema,
} from "@/server/validation";

import { getDemoTenantId } from "../queries/tenant";
import { actionError, actionOk, validationError } from "./result";

async function ensureSpace(tenantId: string, id: string) {
  return db.space.findFirst({ where: { id, tenantId } });
}

async function ensureResource(tenantId: string, id: string) {
  return db.resource.findFirst({ where: { id, tenantId } });
}

async function ensurePackage(tenantId: string, id: string) {
  return db.package.findFirst({ where: { id, tenantId } });
}

async function ensureAddOn(tenantId: string, id: string) {
  return db.addOn.findFirst({ where: { id, tenantId } });
}

async function validateSpaceLink(tenantId: string, defaultSpaceId?: string) {
  if (!defaultSpaceId) {
    return true;
  }

  return Boolean(await ensureSpace(tenantId, defaultSpaceId));
}

async function validateResourceLink(tenantId: string, linkedResourceId?: string) {
  if (!linkedResourceId) {
    return true;
  }

  return Boolean(await ensureResource(tenantId, linkedResourceId));
}

export async function createSpace(input: SpaceInput) {
  const parsed = spaceSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const space = await db.space.create({
    data: { tenantId, ...parsed.data },
  });

  return actionOk(space);
}

export async function updateSpace(id: string, input: UpdateSpaceInput) {
  const parsed = updateSpaceSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await ensureSpace(tenantId, id);

  if (!existing) {
    return actionError({ error: "Space not found.", code: "NOT_FOUND" });
  }

  const space = await db.space.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(space);
}

export async function createResource(input: ResourceInput) {
  const parsed = resourceSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const resource = await db.resource.create({
    data: { tenantId, ...parsed.data },
  });

  return actionOk(resource);
}

export async function updateResource(id: string, input: UpdateResourceInput) {
  const parsed = updateResourceSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await ensureResource(tenantId, id);

  if (!existing) {
    return actionError({ error: "Resource not found.", code: "NOT_FOUND" });
  }

  const resource = await db.resource.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(resource);
}

export async function createPackage(input: PackageInput) {
  const parsed = packageSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();

  if (!(await validateSpaceLink(tenantId, parsed.data.defaultSpaceId))) {
    return actionError({
      error: "Default space not found.",
      code: "NOT_FOUND",
    });
  }

  const item = await db.package.create({
    data: { tenantId, ...parsed.data },
  });

  return actionOk(item);
}

export async function updatePackage(id: string, input: UpdatePackageInput) {
  const parsed = updatePackageSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await ensurePackage(tenantId, id);

  if (!existing) {
    return actionError({ error: "Package not found.", code: "NOT_FOUND" });
  }

  if (!(await validateSpaceLink(tenantId, parsed.data.defaultSpaceId))) {
    return actionError({
      error: "Default space not found.",
      code: "NOT_FOUND",
    });
  }

  const item = await db.package.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(item);
}

export async function createAddOn(input: AddOnInput) {
  const parsed = addOnSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();

  if (!(await validateResourceLink(tenantId, parsed.data.linkedResourceId))) {
    return actionError({
      error: "Linked resource not found.",
      code: "NOT_FOUND",
    });
  }

  const addOn = await db.addOn.create({
    data: { tenantId, ...parsed.data },
  });

  return actionOk(addOn);
}

export async function updateAddOn(id: string, input: UpdateAddOnInput) {
  const parsed = updateAddOnSchema.safeParse(input);

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  const tenantId = await getDemoTenantId();
  const existing = await ensureAddOn(tenantId, id);

  if (!existing) {
    return actionError({ error: "Add-on not found.", code: "NOT_FOUND" });
  }

  if (!(await validateResourceLink(tenantId, parsed.data.linkedResourceId))) {
    return actionError({
      error: "Linked resource not found.",
      code: "NOT_FOUND",
    });
  }

  const addOn = await db.addOn.update({
    where: { id },
    data: parsed.data,
  });

  return actionOk(addOn);
}
