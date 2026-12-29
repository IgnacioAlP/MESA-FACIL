import { z } from "zod";

export const tableNumberSchema = z.coerce.number().int().positive();
export const uuidSchema = z.string().uuid();

export const menuItemSchema = z.object({
  categoryId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  price: z.coerce.number().finite().nonnegative(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("")),
  available: z.boolean().optional(),
});

export const menuItemPatchSchema = menuItemSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Debe incluir al menos un campo para actualizar.",
);

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  sortOrder: z.coerce.number().int().optional(),
});

export const tableCreateSchema = z.object({
  number: z.coerce.number().int().positive(),
  label: z.string().trim().min(1).max(80).optional(),
});

export const orderCreateSchema = z.object({
  tableNumber: tableNumberSchema,
  customerName: z.string().trim().max(100).optional().nullable(),
  items: z.array(
    z.object({
      menuItemId: uuidSchema,
      quantity: z.coerce.number().int().min(1).max(50),
      notes: z.string().trim().max(500).optional().nullable(),
    }),
  ).min(1).max(50),
});

export const orderStatusSchema = z.object({
  status: z.enum(["PENDING", "PREPARING", "READY", "DELIVERED", "CANCELLED"]),
});

export const alertCreateSchema = z.object({
  tableNumber: tableNumberSchema,
  type: z.enum(["CALL_WAITER", "REQUEST_BILL"]),
});
