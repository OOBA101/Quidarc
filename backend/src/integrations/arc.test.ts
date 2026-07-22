import { describe, expect, it } from 'vitest';
import { formatArcAmount, parseArcAmount, normalizeRpcUrl } from '../../server/integrations/arc/arcClient.js';

describe('server Arc integration helpers', () => {
  it('parses decimal values to wei for Arc transfers', () => {
    expect(parseArcAmount('1.5')).toBe(1500000000000000000n);
  });

  it('formats balances back to readable ether values', () => {
    expect(formatArcAmount(1500000000000000000n)).toBe('1.5');
  });

  it('normalizes RPC URLs', () => {
    expect(normalizeRpcUrl('rpc.arc.testnet')).toBe('https://rpc.arc.testnet');
  });
});
