import { z } from "zod";

export const dealSchema = z.object({
  account: z.string().min(1, "Account name is required"),
  contactPerson: z.string().optional().default(""),
  dealValue: z.coerce.number().min(0),
  stage: z.enum(["LEAD", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"]),
  probability: z.coerce.number().min(0).max(100),
  expectedCloseDate: z.string().optional(),
  nextStep: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  partnerId: z.string().optional(),
});
