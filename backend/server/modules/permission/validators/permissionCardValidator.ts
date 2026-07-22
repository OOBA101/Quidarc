import { z } from 'zod';

export const permissionCardValidator = z.object({
  name: z.string().min(1),
  actions: z.array(z.enum(['swap', 'transfer', 'bridge', 'claim'])).default([]),
  dailySpendLimit: z.number().nonnegative(),
  protocolAllowlist: z.array(z.string()).default([]),
  expiryDate: z.string().optional(),
});
