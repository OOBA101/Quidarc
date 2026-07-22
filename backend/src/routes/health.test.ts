import { describe, expect, it } from 'vitest';
import { createHealthRoutes } from '../../server/routes/health.js';

describe('server health route', () => {
  it('returns ok status from the new server architecture', async () => {
    const app = await import('fastify').then(({ default: Fastify }) => Fastify());
    await app.register(createHealthRoutes);

    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ok: true });
  });
});
