import { z } from "zod";

export const AuditBlockSchema = z.object({
  title: z.string(),
  hours: z.number().nonnegative(),
  category: z.enum([
    "Meeting",
    "Admin",
    "Deep Work",
    "Sales",
    "Content",
    "Family-Personal",
    "Recharge",
    "Travel",
    "Reactive",
  ]),
  energy: z.enum(["green", "yellow", "red"]),
  drip: z.enum(["Delegate", "Replace", "Invest", "Produce"]),
  right_direction: z.boolean(),
  right_person: z.boolean(),
  verdict: z.enum(["keep", "stop", "delegate", "eliminate"]),
});

export const AuditBlocksArraySchema = z.array(AuditBlockSchema);
