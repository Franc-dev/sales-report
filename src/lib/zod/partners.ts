import { z } from "zod";
import { EAST_AFRICAN_COUNTRIES } from "@/lib/countries";

export const partnerSchema = z.object({
  name: z.string().min(1, "Partner name is required"),
  country: z.enum(EAST_AFRICAN_COUNTRIES),
  notes: z.string().optional().default(""),
});
