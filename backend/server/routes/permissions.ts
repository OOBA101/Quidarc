import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { PermissionService } from '../modules/permission/permissionService.js';
import { ExecutionService } from '../modules/execution/executionService.js';

const permissionSchema = z.object({
  name: z.string().min(1),
  actions: z.array(z.enum(['swap', 'transfer', 'bridge', 'claim'])).default([]),
  dailySpendLimit: z.number().nonnegative(),
  protocolAllowlist: z.array(z.string()).default([]),
  expiryDate: z.string().optional(),
});

const confirmationSchema = z.object({
  kind: z.enum(['swap', 'transfer']),
  summary: z.string(),
  walletAddress: z.string().optional(),
  amount: z.string().optional(),
  toAddress: z.string().optional(),
  permissionCardId: z.string().optional(),
  protocol: z.string().optional(),
});

export const createPermissionRoutes: FastifyPluginAsync = async (fastify) => {
  const permissionService = new PermissionService();
  const executionService = new ExecutionService();

  fastify.get('/api/permissions', async () => permissionService.listCards());

  fastify.post('/api/permissions', async (request, reply) => {
    const parsed = permissionSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: 'Permission card payload is invalid.' };
    }

    return permissionService.createCard(parsed.data);
  });

  fastify.post('/api/permissions/:id/revoke', async (request, reply) => {
    const id = (request.params as { id: string }).id;
    return permissionService.revokeCard(id);
  });

  fastify.post('/api/transactions/confirm', async (request, reply) => {
    const parsed = confirmationSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: 'Transaction confirmation payload is invalid.' };
    }

    return executionService.executeConfirmedAction(parsed.data);
  });
};
