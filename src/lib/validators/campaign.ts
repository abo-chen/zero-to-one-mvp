import { z } from "zod";

export const campaignQuerySchema = z
  .object({
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate <= data.endDate;
      }
      return true;
    },
    { message: "startDate must be before or equal to endDate" }
  );

export type CampaignQueryInput = z.infer<typeof campaignQuerySchema>;
