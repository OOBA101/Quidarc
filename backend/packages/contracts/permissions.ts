export type PermissionAction = 'swap' | 'transfer' | 'bridge' | 'claim';

export interface PermissionCardContract {
  id: string;
  name: string;
  actions: PermissionAction[];
  dailySpendLimit: number;
  protocolAllowlist: string[];
  status: 'active' | 'revoked' | 'expired';
  expiryDate?: string;
}
