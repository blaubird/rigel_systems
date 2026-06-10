import { ResourceType } from "@prisma/client";
import type { ReactNode } from "react";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { AppNav } from "@/components/layout/app-nav";
import { ActionFeedback } from "@/components/shared/action-error";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createAddOn,
  createPackage,
  createResource,
  createSpace,
  updateAddOn,
  updatePackage,
  updateResource,
  updateSpace,
} from "@/server/actions";
import { listAddOns, listPackages, listResources, listSpaces } from "@/server/queries";

import { feedbackPath, getSearchParam, type SearchParams } from "../_lib/page-feedback";

export const dynamic = "force-dynamic";

function numberValue(value: FormDataEntryValue | null, fallback = 0) {
  const text = String(value ?? "");
  return text ? Number(text) : fallback;
}

function optionalNumber(value: FormDataEntryValue | null) {
  const text = String(value ?? "");
  return text ? Number(text) : undefined;
}

function optionalId(value: FormDataEntryValue | null) {
  const text = String(value ?? "");
  return text || undefined;
}

function checkboxValue(formData: FormData) {
  return formData.get("isActive") === "on";
}

function money(value: { toNumber: () => number } | number) {
  const amount = typeof value === "number" ? value : value.toNumber();
  return String(amount);
}

function catalogRedirect(result: { ok: boolean; error?: string }, success: string) {
  revalidatePath("/catalog");
  redirect(
    feedbackPath(
      "/catalog",
      result.ok ? { success } : { error: result.error ?? "Catalog update failed." }
    )
  );
}

async function createSpaceForm(formData: FormData) {
  "use server";

  const result = await createSpace({
    name: String(formData.get("name") ?? ""),
    capacity: optionalNumber(formData.get("capacity")),
    baseHourlyPrice: numberValue(formData.get("baseHourlyPrice")),
    description: String(formData.get("description") ?? ""),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Space created.");
}

async function updateSpaceForm(formData: FormData) {
  "use server";

  const result = await updateSpace(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? ""),
    capacity: optionalNumber(formData.get("capacity")),
    baseHourlyPrice: numberValue(formData.get("baseHourlyPrice")),
    description: String(formData.get("description") ?? ""),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Space updated.");
}

async function createResourceForm(formData: FormData) {
  "use server";

  const result = await createResource({
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ResourceType.OTHER) as never,
    quantity: numberValue(formData.get("quantity"), 1),
    unitPrice: numberValue(formData.get("unitPrice")),
    description: String(formData.get("description") ?? ""),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Resource created.");
}

async function updateResourceForm(formData: FormData) {
  "use server";

  const result = await updateResource(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? ResourceType.OTHER) as never,
    quantity: numberValue(formData.get("quantity"), 1),
    unitPrice: numberValue(formData.get("unitPrice")),
    description: String(formData.get("description") ?? ""),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Resource updated.");
}

async function createPackageForm(formData: FormData) {
  "use server";

  const result = await createPackage({
    name: String(formData.get("name") ?? ""),
    durationMinutes: numberValue(formData.get("durationMinutes"), 60),
    basePrice: numberValue(formData.get("basePrice")),
    description: String(formData.get("description") ?? ""),
    defaultSpaceId: optionalId(formData.get("defaultSpaceId")),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Package created.");
}

async function updatePackageForm(formData: FormData) {
  "use server";

  const result = await updatePackage(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? ""),
    durationMinutes: numberValue(formData.get("durationMinutes"), 60),
    basePrice: numberValue(formData.get("basePrice")),
    description: String(formData.get("description") ?? ""),
    defaultSpaceId: optionalId(formData.get("defaultSpaceId")),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Package updated.");
}

async function createAddOnForm(formData: FormData) {
  "use server";

  const result = await createAddOn({
    name: String(formData.get("name") ?? ""),
    price: numberValue(formData.get("price")),
    description: String(formData.get("description") ?? ""),
    linkedResourceId: optionalId(formData.get("linkedResourceId")),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Add-on created.");
}

async function updateAddOnForm(formData: FormData) {
  "use server";

  const result = await updateAddOn(String(formData.get("id") ?? ""), {
    name: String(formData.get("name") ?? ""),
    price: numberValue(formData.get("price")),
    description: String(formData.get("description") ?? ""),
    linkedResourceId: optionalId(formData.get("linkedResourceId")),
    isActive: checkboxValue(formData),
  });

  catalogRedirect(result, "Add-on updated.");
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = searchParams ? await searchParams : {};
  const [spaces, resources, packages, addOns] = await Promise.all([
    listSpaces(),
    listResources(),
    listPackages(),
    listAddOns(),
  ]);
  const error = getSearchParam(params, "error");
  const success = getSearchParam(params, "success");

  return (
    <>
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold">Catalog</h1>
          <p className="text-sm text-muted-foreground">
            Configure spaces, resources, packages, and add-ons for the pilot tenant.
          </p>
        </div>
        <ActionFeedback error={error} success={success} />

        <section className="grid gap-4 xl:grid-cols-2">
          <CatalogPanel title="Spaces" action={createSpaceForm}>
            <TextInput name="name" label="Name" required />
            <TextInput name="capacity" label="Capacity" type="number" />
            <TextInput name="baseHourlyPrice" label="Hourly price" type="number" required />
            <TextInput name="description" label="Description" />
          </CatalogPanel>

          <CatalogPanel title="Resources" action={createResourceForm}>
            <TextInput name="name" label="Name" required />
            <SelectInput name="type" label="Type" options={Object.values(ResourceType)} />
            <TextInput name="quantity" label="Quantity" type="number" defaultValue="1" required />
            <TextInput name="unitPrice" label="Unit price" type="number" defaultValue="0" required />
            <TextInput name="description" label="Description" />
          </CatalogPanel>

          <CatalogPanel title="Packages" action={createPackageForm}>
            <TextInput name="name" label="Name" required />
            <TextInput name="durationMinutes" label="Minutes" type="number" defaultValue="60" required />
            <TextInput name="basePrice" label="Base price" type="number" required />
            <SelectInput
              name="defaultSpaceId"
              label="Default space"
              options={spaces.map((space) => ({ label: space.name, value: space.id }))}
              optionalLabel="No default"
            />
            <TextInput name="description" label="Description" />
          </CatalogPanel>

          <CatalogPanel title="Add-ons" action={createAddOnForm}>
            <TextInput name="name" label="Name" required />
            <TextInput name="price" label="Price" type="number" required />
            <SelectInput
              name="linkedResourceId"
              label="Linked resource"
              options={resources.map((resource) => ({
                label: resource.name,
                value: resource.id,
              }))}
              optionalLabel="No linked resource"
            />
            <TextInput name="description" label="Description" />
          </CatalogPanel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Spaces</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {spaces.map((space) => (
                <form key={space.id} action={updateSpaceForm} className="grid gap-3 rounded-md border border-border p-3">
                  <input type="hidden" name="id" value={space.id} />
                  <div className="flex items-center justify-between">
                    <StatusBadge value={space.isActive ? "Active" : "Inactive"} />
                    <Button type="submit" size="sm">Update</Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <TextInput name="name" label="Name" defaultValue={space.name} required />
                    <TextInput name="capacity" label="Capacity" type="number" defaultValue={space.capacity ?? ""} />
                    <TextInput name="baseHourlyPrice" label="Hourly" type="number" defaultValue={money(space.baseHourlyPrice)} required />
                  </div>
                  <TextInput name="description" label="Description" defaultValue={space.description ?? ""} />
                  <ActiveCheckbox defaultChecked={space.isActive} />
                </form>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Resources</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {resources.map((resource) => (
                <form key={resource.id} action={updateResourceForm} className="grid gap-3 rounded-md border border-border p-3">
                  <input type="hidden" name="id" value={resource.id} />
                  <div className="flex items-center justify-between">
                    <StatusBadge value={resource.isActive ? "Active" : "Inactive"} />
                    <Button type="submit" size="sm">Update</Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-4">
                    <TextInput name="name" label="Name" defaultValue={resource.name} required />
                    <SelectInput name="type" label="Type" options={Object.values(ResourceType)} defaultValue={resource.type} />
                    <TextInput name="quantity" label="Qty" type="number" defaultValue={resource.quantity} required />
                    <TextInput name="unitPrice" label="Unit" type="number" defaultValue={money(resource.unitPrice)} required />
                  </div>
                  <TextInput name="description" label="Description" defaultValue={resource.description ?? ""} />
                  <ActiveCheckbox defaultChecked={resource.isActive} />
                </form>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Packages</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {packages.map((item) => (
                <form key={item.id} action={updatePackageForm} className="grid gap-3 rounded-md border border-border p-3">
                  <input type="hidden" name="id" value={item.id} />
                  <div className="flex items-center justify-between">
                    <StatusBadge value={item.isActive ? "Active" : "Inactive"} />
                    <Button type="submit" size="sm">Update</Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-4">
                    <TextInput name="name" label="Name" defaultValue={item.name} required />
                    <TextInput name="durationMinutes" label="Minutes" type="number" defaultValue={item.durationMinutes} required />
                    <TextInput name="basePrice" label="Price" type="number" defaultValue={money(item.basePrice)} required />
                    <SelectInput
                      name="defaultSpaceId"
                      label="Space"
                      options={spaces.map((space) => ({ label: space.name, value: space.id }))}
                      optionalLabel="No default"
                      defaultValue={item.defaultSpaceId ?? ""}
                    />
                  </div>
                  <TextInput name="description" label="Description" defaultValue={item.description ?? ""} />
                  <ActiveCheckbox defaultChecked={item.isActive} />
                </form>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add-ons</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {addOns.map((addOn) => (
                <form key={addOn.id} action={updateAddOnForm} className="grid gap-3 rounded-md border border-border p-3">
                  <input type="hidden" name="id" value={addOn.id} />
                  <div className="flex items-center justify-between">
                    <StatusBadge value={addOn.isActive ? "Active" : "Inactive"} />
                    <Button type="submit" size="sm">Update</Button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <TextInput name="name" label="Name" defaultValue={addOn.name} required />
                    <TextInput name="price" label="Price" type="number" defaultValue={money(addOn.price)} required />
                    <SelectInput
                      name="linkedResourceId"
                      label="Resource"
                      options={resources.map((resource) => ({
                        label: resource.name,
                        value: resource.id,
                      }))}
                      optionalLabel="No linked resource"
                      defaultValue={addOn.linkedResourceId ?? ""}
                    />
                  </div>
                  <TextInput name="description" label="Description" defaultValue={addOn.description ?? ""} />
                  <ActiveCheckbox defaultChecked={addOn.isActive} />
                </form>
              ))}
            </CardContent>
          </Card>
        </section>
      </main>
    </>
  );
}

function CatalogPanel({
  title,
  action,
  children,
}: {
  title: string;
  action: (formData: FormData) => Promise<void>;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create {title.toLowerCase().replace(/s$/, "")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-3">
          <div className="grid gap-3 md:grid-cols-2">{children}</div>
          <ActiveCheckbox defaultChecked />
          <Button type="submit">Create</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function TextInput({
  name,
  label,
  type = "text",
  defaultValue = "",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string | number;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} required={required} />
    </div>
  );
}

function SelectInput({
  name,
  label,
  options,
  defaultValue,
  optionalLabel,
}: {
  name: string;
  label: string;
  options: Array<string | { label: string; value: string }>;
  defaultValue?: string;
  optionalLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
      >
        {optionalLabel ? <option value="">{optionalLabel}</option> : null}
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const labelText = typeof option === "string" ? option.replaceAll("_", " ") : option.label;

          return (
            <option key={value} value={value}>
              {labelText}
            </option>
          );
        })}
      </select>
    </div>
  );
}

function ActiveCheckbox({ defaultChecked }: { defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="isActive" defaultChecked={defaultChecked} />
      Active
    </label>
  );
}
