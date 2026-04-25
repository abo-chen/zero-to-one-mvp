import { z } from "zod";

export const createVehicleSchema = z.object({
  driverId: z.number().int().positive("Driver ID must be a positive integer"),
  make: z.string().min(1, "Make is required").max(50),
  model: z.string().min(1, "Model is required").max(50),
  year: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear() + 1, "Year cannot be in the far future"),
  insurancePolicy: z
    .string()
    .min(1, "Insurance policy is required")
    .max(100)
    .regex(/^[A-Za-z0-9\-]{5,30}$/, "Only letters, numbers, and hyphens allowed (5-30 chars)"),
  insuranceExpiry: z.coerce.date(),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
