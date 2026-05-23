import { z } from "zod";

export const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  monthlyRevenueTarget: z.coerce.number().min(0, "Must be 0 or greater"),
  monthlyCallsTarget: z.coerce.number().min(0, "Must be 0 or greater"),
  monthlyMeetingsTarget: z.coerce.number().min(0, "Must be 0 or greater"),
});

export const updateUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  monthlyRevenueTarget: z.coerce.number().min(0, "Must be 0 or greater"),
  monthlyCallsTarget: z.coerce.number().min(0, "Must be 0 or greater"),
  monthlyMeetingsTarget: z.coerce.number().min(0, "Must be 0 or greater"),
  isActive: z.coerce.boolean(),
});

export const patchUserSchema = z.object({
  name: z.string().min(1).optional(),
  monthlyRevenueTarget: z.coerce.number().min(0).optional(),
  monthlyCallsTarget: z.coerce.number().min(0).optional(),
  monthlyMeetingsTarget: z.coerce.number().min(0).optional(),
  isActive: z.boolean().optional(),
});
