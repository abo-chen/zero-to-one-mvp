import { z } from "zod";

export const createDriverSchema = z.object({
  fullName: z.string().min(1, "Full name is required").max(200),
  email: z.string().email("Invalid email address").max(255),
  phone: z
    .string()
    .min(1, "Phone is required")
    .max(30)
    .regex(/^[\d\s\+\-\(\)]{7,20}$/, "Invalid phone number format"),
  licenseNumber: z
    .string()
    .min(1, "License number is required")
    .max(50)
    .regex(/^[A-Za-z0-9\-]{3,20}$/, "Only letters, numbers, and hyphens allowed"),
  licenseState: z.string().min(1, "License state is required").max(50),
  campaignId: z.number().int().positive("Campaign ID must be a positive integer"),
});

export type CreateDriverInput = z.infer<typeof createDriverSchema>;
