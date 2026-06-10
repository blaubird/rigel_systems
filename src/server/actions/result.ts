import type { z } from "zod";

export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
      code?: string;
    };

export function actionOk<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function actionError<T = never>({
  error,
  code,
  fieldErrors,
}: {
  error: string;
  code?: string;
  fieldErrors?: Record<string, string[]>;
}): ActionResult<T> {
  return { ok: false, error, code, fieldErrors };
}

export function validationError<T = never>(
  error: z.ZodError
): ActionResult<T> {
  const flattened = error.flatten();

  return actionError({
    error: "Invalid input.",
    code: "VALIDATION_ERROR",
    fieldErrors: flattened.fieldErrors,
  });
}
