import { FormEvent, useEffect, useMemo, useState } from 'react';

type PermissionCard = {
  id: string;
  name: string;
  actions: string[];
  dailySpendLimit: number;
  protocolAllowlist: string[];
  status: string;
  expiryDate?: string;
};

type WalletRecord = {
  address: string;
  encryptedKeyMaterial: string;
  chainId: number;
  createdAt: string;
};

type NewsItem = { id: string; title: string; summary: string };
type DAppItem = { id: string; name: string; category: string; summary: string };
type ConfirmationState = {
  kind: 'swap' | 'transfer';
  summary: string;
};

type ActivityItem = {
  id: string;
  kind: string;
  summary: string;
  status: string;
  permissionCardId?: string;
  quote?: {
    kind: string;
    amount: string;
    protocol: string;
    slippage: string;
    fee: string;
    requiresConfirmation: boolean;
  };
};

const API_BASE = '/api';
const WALLET_STORAGE_KEY = 'quidarc-wallet';

function hexFromBytes(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function bytesFromHex(value: string) {
  const normalized = value.startsWith('0x') ? value.slice(2) : value;
  const bytes = new Uint8Array(normalized.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(normalized.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

async function derivePrivateKey(input: string) {
  const normalized = input.trim();
  if (/^[0-9a-fA-F]{64}$/.test(normalized)) {
    return normalized.toLowerCase();
  }

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
  return hexFromBytes(new Uint8Array(digest));
}

async function deriveAddress(privateKeyHex: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(privateKeyHex));
  const addressBytes = new Uint8Array(digest).slice(0, 20);
  return `0x${hexFromBytes(addressBytes)}`;
}

async function encryptPrivateKey(privateKeyHex: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(privateKeyHex));
  return {
    salt: hexFromBytes(salt),
    iv: hexFromBytes(iv),
    cipherText: hexFromBytes(new Uint8Array(ciphertext)),
  };
}

async function createWalletRecord(password: string, seedPhrase?: string) {
  const privateKeyHex = seedPhrase ? await derivePrivateKey(seedPhrase) : hexFromBytes(crypto.getRandomValues(new Uint8Array(32)));
  const address = await deriveAddress(privateKeyHex);
  const encryptedKeyMaterial = JSON.stringify(await encryptPrivateKey(privateKeyHex, password));
  return {
    address,
    encryptedKeyMaterial,
    chainId: 5042002,
    createdAt: new Date().toISOString(),
  } satisfies WalletRecord;
}

function App() {
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [wallet, setWallet] = useState<WalletRecord | null>(null);
  const [walletPassword, setWalletPassword] = useState('');
  const [walletSeed, setWalletSeed] = useState('');
  const [walletBalance, setWalletBalance] = useState('');
  const [transferRecipient, setTransferRecipient] = useState('');
  const [transferAmount, setTransferAmount] = useState('0.01');
  const [permissions, setPermissions] = useState<PermissionCard[]>([]);
  const [permissionName, setPermissionName] = useState('');
  const [permissionActions, setPermissionActions] = useState('swap,transfer');
  const [permissionLimit, setPermissionLimit] = useState('100');
  const [permissionProtocols, setPermissionProtocols] = useState('uniswap');
  const [permissionExpiry, setPermissionExpiry] = useState('');
  const [editingPermissionId, setEditingPermissionId] = useState<string | null>(null);
  const [permissionMessage, setPermissionMessage] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [dapps, setDapps] = useState<DAppItem[]>([]);

  useEffect(() => {
    const stored = window.localStorage.getItem(WALLET_STORAGE_KEY);
    if (stored) {
      setWallet(JSON.parse(stored) as WalletRecord);
    }

    fetch(`${API_BASE}/permissions`).then(async (res) => {
      const payload = (await res.json()) as { cards: PermissionCard[] };
      setPermissions(payload.cards);
    });

    fetch(`${API_BASE}/news`).then(async (res) => {
      const payload = (await res.json()) as { items: NewsItem[] };
      setNews(payload.items);
    });

    fetch(`${API_BASE}/dapps`).then(async (res) => {
      const payload = (await res.json()) as { items: DAppItem[] };
      setDapps(payload.items);
    });

    fetch(`${API_BASE}/transactions/confirm`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'transfer', summary: 'Seed activity', walletAddress: '0x0000000000000000000000000000000000000000', amount: '0.01', toAddress: '0x0000000000000000000000000000000000000000', permissionCardId: 'card-1', protocol: 'uniswap' }) }).then(async (res) => {
      const payload = await res.json();
      if (payload.transaction) {
        setActivities((current) => [payload.transaction, ...current]);
      }
    });
  }, []);

  const permissionSummary = useMemo(() => permissions.map((card) => `${card.name} (${card.status})`).join(' • '), [permissions]);

  const refreshBalance = async (address: string) => {
    const response = await fetch(`${API_BASE}/wallet/balance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address }),
    });
    const payload = await response.json();
    if (payload.balance) {
      setWalletBalance(payload.balance);
    }
  };

  const handleCreateWallet = async () => {
    if (walletPassword.length < 8) {
      setReply('Use a password with at least 8 characters.');
      return;
    }

    const record = await createWalletRecord(walletPassword, walletSeed || undefined);
    setWallet(record);
    window.localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(record));
    setReply(`Wallet ready. Address: ${record.address}`);
    setWalletPassword('');
    setWalletSeed('');
    await refreshBalance(record.address);
  };

  const handleImportWallet = async () => {
    if (walletPassword.length < 8 || !walletSeed.trim()) {
      setReply('Enter a seed phrase or private key and a password of at least 8 characters.');
      return;
    }

    const record = await createWalletRecord(walletPassword, walletSeed);
    setWallet(record);
    window.localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify(record));
    setReply(`Wallet imported. Address: ${record.address}`);
    setWalletPassword('');
    setWalletSeed('');
    await refreshBalance(record.address);
  };

  const handleSendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = message.trim();

    if (!trimmed) {
      return;
    }

    const response = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: trimmed }),
    });
    const payload = await response.json();

    if (payload.intent === 'balance' && wallet?.address) {
      await refreshBalance(wallet.address);
    }

    setReply(payload.reply);
    setConfirmation(payload.confirmation ? { kind: payload.confirmation.kind, summary: payload.confirmation.summary } : null);
    setMessage('');
  };

  const handleConfirmExecution = async () => {
    const response = await fetch(`${API_BASE}/transactions/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: confirmation?.kind,
        summary: confirmation?.summary,
        walletAddress: wallet?.address,
        amount: transferAmount,
        toAddress: transferRecipient || '0x0000000000000000000000000000000000000000',
        privateKeyHex: '0x00',
        permissionCardId: permissions[0]?.id,
        protocol: 'uniswap',
      }),
    });
    const payload = await response.json();
    setReply(payload.message);
    setConfirmation(null);
    if (payload.transaction) {
      setActivities((current) => [payload.transaction, ...current]);
    }
  };

  const handleCreatePermission = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch(`${API_BASE}/permissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: permissionName,
        actions: permissionActions.split(',').map((entry) => entry.trim()).filter(Boolean),
        dailySpendLimit: Number(permissionLimit),
        protocolAllowlist: permissionProtocols.split(',').map((entry) => entry.trim()).filter(Boolean),
        expiryDate: permissionExpiry || undefined,
      }),
    });
    const payload = await response.json();
    setPermissions((current) => [...current, payload.card]);
    setActivities((current) => [{ id: `activity-${Date.now()}`, kind: 'permission-created', summary: `Created permission card ${payload.card.name}`, status: 'active', permissionCardId: payload.card.id }, ...current]);
    setPermissionMessage(`Permission card created: ${payload.card.name}`);
    setPermissionName('');
    setPermissionActions('swap,transfer');
    setPermissionLimit('100');
    setPermissionProtocols('uniswap');
    setPermissionExpiry('');
    setEditingPermissionId(null);
  };

  const handleEditPermission = (card: PermissionCard) => {
    setEditingPermissionId(card.id);
    setPermissionName(card.name);
    setPermissionActions(card.actions.join(','));
    setPermissionLimit(String(card.dailySpendLimit));
    setPermissionProtocols(card.protocolAllowlist.join(','));
    setPermissionExpiry(card.expiryDate || '');
  };

  const handleRevokePermission = async (id: string) => {
    const response = await fetch(`${API_BASE}/permissions/${id}/revoke`, { method: 'POST' });
    const payload = await response.json();
    setPermissions((current) => current.map((card) => (card.id === id ? payload.card : card)));
    setActivities((current) => [{ id: `activity-${Date.now()}`, kind: 'permission-revoked', summary: `Revoked permission card ${payload.card.name}`, status: payload.card.status, permissionCardId: payload.card.id }, ...current]);
    setPermissionMessage(`Revoked: ${payload.card.name}`);
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">AI-native wallet for Arc</p>
          <h1>Quidarc</h1>
          <p>Chat-first execution with explicit, revocable permissions.</p>
        </div>
      </header>

      <section className="panel-grid">
        <div className="panel">
          <h2>Chat</h2>
          <form onSubmit={handleSendMessage} className="chat-form">
            <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Ask about balance, swaps, transfers, or Arc" />
            <button type="submit">Send</button>
          </form>
          <div className="card">
            <strong>Agent response</strong>
            <p>{reply || 'The assistant will explain the next step before any transaction is executed.'}</p>
          </div>
          {confirmation ? (
            <div className="card confirmation-card">
              <strong>Explicit confirmation required</strong>
              <p>{confirmation.summary}</p>
              <button className="primary" onClick={handleConfirmExecution} type="button">
                Confirm execution
              </button>
            </div>
          ) : null}
        </div>

        <div className="panel">
          <h2>Wallet</h2>
          <div className="card">
            <strong>Address</strong>
            <p>{wallet?.address || 'Create or import a wallet to get started.'}</p>
          </div>
          <div className="card">
            <strong>Arc Testnet balance</strong>
            <p>{walletBalance || 'Balance pending...'}</p>
          </div>
          <div className="card">
            <strong>Transfer</strong>
            <input value={transferRecipient} onChange={(event) => setTransferRecipient(event.target.value)} placeholder="Recipient address" />
            <input value={transferAmount} onChange={(event) => setTransferAmount(event.target.value)} placeholder="Amount" />
          </div>
          <div className="card">
            <strong>Create wallet</strong>
            <input value={walletPassword} onChange={(event) => setWalletPassword(event.target.value)} placeholder="Password (8+ chars)" />
            <input value={walletSeed} onChange={(event) => setWalletSeed(event.target.value)} placeholder="Optional seed phrase or private key" />
            <div className="button-row">
              <button className="primary" onClick={handleCreateWallet} type="button">Create wallet</button>
              <button className="secondary" onClick={handleImportWallet} type="button">Import wallet</button>
            </div>
          </div>
          <div className="card">
            <strong>Permission cards</strong>
            <p>{permissionSummary || 'No cards yet.'}</p>
          </div>
        </div>
      </section>

      <section className="panel-grid">
        <div className="panel">
          <h2>Create permission card</h2>
          <form onSubmit={handleCreatePermission} className="stacked-form">
            <input value={permissionName} onChange={(event) => setPermissionName(event.target.value)} placeholder="Card name" />
            <input value={permissionActions} onChange={(event) => setPermissionActions(event.target.value)} placeholder="Actions (swap,transfer)" />
            <input value={permissionLimit} onChange={(event) => setPermissionLimit(event.target.value)} placeholder="Daily spend limit" />
            <input value={permissionProtocols} onChange={(event) => setPermissionProtocols(event.target.value)} placeholder="Protocols (uniswap,curve)" />
            <input value={permissionExpiry} onChange={(event) => setPermissionExpiry(event.target.value)} placeholder="Expiry date" />
            <button className="primary" type="submit">{editingPermissionId ? 'Save changes' : 'Create card'}</button>
            {editingPermissionId ? (
              <button className="secondary" type="button" onClick={() => {
                setEditingPermissionId(null);
                setPermissionName('');
                setPermissionActions('swap,transfer');
                setPermissionLimit('100');
                setPermissionProtocols('uniswap');
                setPermissionExpiry('');
              }}>
                Cancel
              </button>
            ) : null}
          </form>
          {permissionMessage ? <p className="hint">{permissionMessage}</p> : null}
        </div>

        <div className="panel">
          <h2>Permission cards</h2>
          {permissions.map((card) => (
            <div className="card" key={card.id}>
              <strong>{card.name}</strong>
              <p>{card.actions.join(', ')}</p>
              <p>Spend limit: {card.dailySpendLimit} • Protocols: {card.protocolAllowlist.join(', ') || 'none'}</p>
              <div className="button-row">
                <span className="pill">{card.status}</span>
                <button className="secondary" onClick={() => handleEditPermission(card)} type="button">
                  Edit
                </button>
                <button className="secondary" onClick={() => handleRevokePermission(card.id)} type="button">
                  Revoke
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-grid">
        <div className="panel">
          <h2>Activity log</h2>
          {activities.map((activity) => (
            <div className="card" key={activity.id}>
              <strong>{activity.summary}</strong>
              <p>Status: {activity.status}</p>
              {activity.quote ? <p>{activity.quote.protocol} • {activity.quote.amount} • {activity.quote.fee}</p> : null}
            </div>
          ))}
        </div>

        <div className="panel">
          <h2>Arc content</h2>
          <div className="card">
            <strong>News</strong>
            {news.map((item) => (
              <p key={item.id}>{item.title}: {item.summary}</p>
            ))}
          </div>
          <div className="card">
            <strong>dApps</strong>
            {dapps.map((item) => (
              <p key={item.id}>{item.name} — {item.category}: {item.summary}</p>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default App;
