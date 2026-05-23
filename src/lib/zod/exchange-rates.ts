import { z } from "zod";
import { EAST_AFRICAN_COUNTRIES } from "@/lib/countries";

export const exchangeRateSchema = z.object({
  country: z.enum(EAST_AFRICAN_COUNTRIES),
  rateToUsd: z.coerce.number().positive("Rate must be a positive number"),
});
