export type PermissionCardInput = {
  name: string;
  actions: Array<'swap' | 'transfer' | 'bridge' | 'claim'>;
  dailySpendLimit: number;
  protocolAllowlist: string[];
  expiryDate?: string;
};

export type PermissionCard = PermissionCardInput & {
  id: string;
  status: 'active' | 'revoked' | 'expired';
};

export class PermissionService {
  private cards: PermissionCard[] = [
    {
      id: 'card-1',
      name: 'Small swaps',
      actions: ['swap'],
      dailySpendLimit: 500,
      protocolAllowlist: ['uniswap'],
      status: 'active',
      expiryDate: '2026-12-31',
    },
  ];

  listCards() {
    return { cards: this.cards };
  }

  createCard(input: PermissionCardInput) {
    const card: PermissionCard = {
      id: `card-${Date.now()}`,
      ...input,
      status: 'active',
    };

    this.cards.push(card);
    return { card };
  }

  revokeCard(id: string) {
    const card = this.cards.find((entry) => entry.id === id);

    if (!card) {
      return { error: 'Permission card not found.' };
    }

    card.status = 'revoked';
    return { card };
  }
}
