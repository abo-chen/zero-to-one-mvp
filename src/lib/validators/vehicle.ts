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
  insurancePolicy: z.string().min(1, "Insurance policy is required").max(100),
  insuranceExpiry: z
    .coerce
    .date()
    .min(new Date(), "Insurance must not be expired"),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;
