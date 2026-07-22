export type PermissionCardDto = {
  name: string;
  actions: Array<'swap' | 'transfer' | 'bridge' | 'claim'>;
  dailySpendLimit: number;
  protocolAllowlist: string[];
  expiryDate?: string;
};
