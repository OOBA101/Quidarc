export interface PermissionCardInput {
  name: string;
  actions: Array<'swap' | 'transfer' | 'bridge' | 'claim'>;
  dailySpendLimit: number;
  protocolAllowlist: string[];
  expiryDate?: string;
}

export interface PermissionCard extends PermissionCardInput {
  id: string;
  status: 'active' | 'revoked' | 'expired';
}
