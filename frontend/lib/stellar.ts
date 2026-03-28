import * as StellarSDK from '@stellar/stellar-sdk';

export const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID!;
export const TOKEN_ID = process.env.NEXT_PUBLIC_TOKEN_ID!;
export const NETWORK = process.env.NEXT_PUBLIC_NETWORK as 'testnet' | 'mainnet';
export const HORIZON_URL = process.env.NEXT_PUBLIC_HORIZON_URL!;
export const SOROBAN_URL = process.env.NEXT_PUBLIC_SOROBAN_URL!;
export const NETWORK_PASSPHRASE = NETWORK === 'mainnet'
  ? StellarSDK.Networks.PUBLIC
  : StellarSDK.Networks.TESTNET;

export const server = new StellarSDK.rpc.Server(SOROBAN_URL);
export const horizonServer = new StellarSDK.Horizon.Server(HORIZON_URL);

// Interfaces matching the contract types
export interface Poll {
  id: number;
  title: string;
  description: string;
  creator: string;
  option_a: PollOption;
  option_b: PollOption;
  is_active: boolean;
  created_at: number;
  ends_at: number;
}

export interface PollOption {
  label: string;
  wallet: string;
  vote_count: number;
}

export interface Vote {
  voter: string;
  option_index: number;
  amount: string;
  timestamp: number;
}

export interface VoteRecord {
  voter: string;
  option_index: number;
  amount: string;
  timestamp: number;
}

export interface PollResults {
  option_a_votes: number;
  option_b_votes: number;
  option_a_label: string;
  option_b_label: string;
  total_votes: number;
  total_value: string;
  is_active: boolean;
}

// Helper to convert string to ScVal
export function stringToScVal(str: string): StellarSDK.xdr.ScVal {
  return StellarSDK.nativeToScVal(str, { type: 'string' });
}

// Helper to convert number/string to u64 ScVal
export function u64ToScVal(num: number): StellarSDK.xdr.ScVal {
  return StellarSDK.nativeToScVal(BigInt(num), { type: 'u64' });
}

// Helper to convert number/string to u32 ScVal
export function u32ToScVal(num: number): StellarSDK.xdr.ScVal {
  return StellarSDK.nativeToScVal(num, { type: 'u32' });
}

// Helper to convert number/string to i128 ScVal
export function i128ToScVal(num: string | number): StellarSDK.xdr.ScVal {
  return StellarSDK.nativeToScVal(BigInt(num), { type: 'i128' });
}

// Helper to convert address to ScVal
export function addressToScVal(address: string): StellarSDK.xdr.ScVal {
  return new StellarSDK.Address(address).toScVal();
}

// Parse ScVal response to native JavaScript types
export function scValToNative(scVal: StellarSDK.xdr.ScVal): any {
  return StellarSDK.scValToNative(scVal);
}

// Get contract reference
export function getContract(): StellarSDK.Contract {
  return new StellarSDK.Contract(CONTRACT_ID);
}

function buildReadonlyAccount(): StellarSDK.Account {
  return new StellarSDK.Account(StellarSDK.Keypair.random().publicKey(), '0');
}

export async function simulateContractCall(
  method: string,
  args: StellarSDK.xdr.ScVal[] = [],
): Promise<any> {
  const tx = new StellarSDK.TransactionBuilder(buildReadonlyAccount(), {
    fee: StellarSDK.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(getContract().call(method, ...args))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if ('error' in sim && sim.error) {
    throw new Error(sim.error);
  }

  if (!('result' in sim) || !sim.result) {
    throw new Error(`No simulation result returned for ${method}`);
  }

  return scValToNative(sim.result.retval);
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'string') return Number(value);
  return 0;
}

export function normalizePoll(raw: any): Poll {
  return {
    id: toNumber(raw.id),
    title: String(raw.title ?? ''),
    description: String(raw.description ?? ''),
    creator: String(raw.creator ?? ''),
    option_a: {
      label: String(raw.option_a?.label ?? ''),
      wallet: String(raw.option_a?.wallet ?? ''),
      vote_count: toNumber(raw.option_a?.vote_count),
    },
    option_b: {
      label: String(raw.option_b?.label ?? ''),
      wallet: String(raw.option_b?.wallet ?? ''),
      vote_count: toNumber(raw.option_b?.vote_count),
    },
    is_active: Boolean(raw.is_active),
    created_at: toNumber(raw.created_at),
    ends_at: toNumber(raw.ends_at),
  };
}

export function normalizePollResults(raw: any): PollResults {
  return {
    option_a_votes: toNumber(raw.option_a_votes),
    option_b_votes: toNumber(raw.option_b_votes),
    option_a_label: String(raw.option_a_label ?? ''),
    option_b_label: String(raw.option_b_label ?? ''),
    total_votes: toNumber(raw.total_votes),
    total_value: String(raw.total_value ?? '0'),
    is_active: Boolean(raw.is_active),
  };
}

export function normalizeVotes(rawVotes: any[]): Vote[] {
  return rawVotes.map((vote) => ({
    voter: String(vote.voter ?? ''),
    option_index: toNumber(vote.option_index),
    amount: String(vote.amount ?? '0'),
    timestamp: toNumber(vote.timestamp),
  }));
}

export async function getPollCount(): Promise<number> {
  const result = await simulateContractCall('get_poll_count');
  return toNumber(result);
}

export async function getPollById(pollId: number): Promise<Poll> {
  const result = await simulateContractCall('get_poll', [u64ToScVal(pollId)]);
  return normalizePoll(result);
}

export async function getPollResults(pollId: number): Promise<PollResults> {
  const result = await simulateContractCall('get_results', [u64ToScVal(pollId)]);
  return normalizePollResults(result);
}

export async function getPollVotes(pollId: number): Promise<Vote[]> {
  const result = await simulateContractCall('get_votes', [u64ToScVal(pollId)]);
  if (!Array.isArray(result)) return [];
  return normalizeVotes(result);
}

export async function waitForTransaction(
  hash: string,
  maxAttempts = 20,
  delayMs = 1500,
): Promise<StellarSDK.rpc.Api.GetTransactionResponse> {
  for (let i = 0; i < maxAttempts; i += 1) {
    const tx = await server.getTransaction(hash);

    if (tx.status === StellarSDK.rpc.Api.GetTransactionStatus.SUCCESS) {
      return tx;
    }

    if (tx.status === StellarSDK.rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error('Transaction failed on-chain.');
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  throw new Error('Transaction is still pending. Please check again in a moment.');
}
