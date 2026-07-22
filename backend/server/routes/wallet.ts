import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { AgentWalletService } from '../modules/agent-wallet/walletService.js';

const walletCreateSchema = z.object({
  password: z.string().min(8),
});

export const createWalletRoutes: FastifyPluginAsync = async (fastify) => {
  const walletService = new AgentWalletService();

  fastify.post('/api/wallet/create', async (request, reply) => {
    const parsed = walletCreateSchema.safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: 'Password must be at least 8 characters.' };
    }

    return walletService.createWallet(parsed.data.password);
  });

  fastify.post('/api/wallet/import', async (request, reply) => {
    const parsed = z.object({ seedPhrase: z.string().min(1), password: z.string().min(8) }).safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: 'A valid seed phrase and password are required.' };
    }

    return walletService.importWallet(parsed.data.seedPhrase, parsed.data.password);
  });

  fastify.post('/api/wallet/balance', async (request, reply) => {
    const parsed = z.object({ address: z.string().min(1), rpcUrl: z.string().optional() }).safeParse(request.body);

    if (!parsed.success) {
      reply.code(400);
      return { error: 'Address is required.' };
    }

    return walletService.getBalance(parsed.data.address, parsed.data.rpcUrl);
  });
};
