import { z } from "zod";

export const optionalTextSchema = z
  .string()
  .trim()
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional();

export const moneySchema = z.number().finite().nonnegative();

export const idSchema = z.string().min(1);

export function validateDateRange(startAt: Date, endAt: Date) {
  return startAt < endAt;
}
