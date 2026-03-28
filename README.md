# 🗳️ Pay-to-Vote (Micro Voting App)

A Soroban smart contract for creating polls where each vote costs **0.1 XLM** (1,000,000 stroops). Built on the Stellar blockchain.

## Project Description

Pay-to-Vote is a decentralized voting application on Stellar Soroban where each vote carries a fixed economic weight (0.1 XLM). Users can create polls, cast paid votes, and view transparent on-chain results.

## Project Vision

The vision is to create a transparent and incentive-aligned voting system where participation has real economic commitment. By attaching a small payment to each vote, the platform reduces spam voting, improves signal quality, and enables direct value flow to winning or preferred outcomes.

## Deployed Smartcontract Details

- Network: Stellar Testnet (expected)
- Contract ID: `CBQGT633N7O42JRIET5Y552SV76QTVBQ4HR6ENFC74K6JWSHEESMOBBS`
- Block Explorer Link: `https://stellar.expert/explorer/testnet/contract/CBQGT633N7O42JRIET5Y552SV76QTVBQ4HR6ENFC74K6JWSHEESMOBBS`

### Block Explorer Screenshot (Deployed Contract)

![Deployed Contract Details](docs/screenshots/contract-details.png)

## UI Screenshots

### Home / Polls List

![Home / Polls List](docs/screenshots/home.png)

### All Polls View

![All Polls View](docs/screenshots/all-polls.png)

### Voting Page

![Voting Page](docs/screenshots/voting-page.png)

### Create Poll Page

![Create Poll Page](docs/screenshots/create-poll.png)

## Project Setup Guide

See the detailed setup instructions in the [Getting Started](#getting-started) section below.

## Future Scope

- Add multi-option polls (more than 2 options).
- Add creator fee controls and configurable vote cost per poll.
- Add indexer-backed analytics dashboard for historical trends.
- Add role-based admin moderation and dispute resolution workflow.
- Add production deployment hardening (monitoring, alerts, and CI/CD).

## What it does

- **Create polls** with two options (Option A and Option B)
- **Each vote = 0.1 XLM** payment sent directly to the option's wallet
- **Count votes** via transactions to each option wallet
- **Prevent double voting** - one vote per address per poll
- **View results** in real-time

## Contract Functions

### Admin Functions
- `initialize(admin)` - Set up the contract with an admin

### Poll Management
- `create_poll(creator, title, description, option_a_label, option_a_wallet, option_b_label, option_b_wallet, duration_seconds)` - Create a new poll
- `close_poll(poll_id, caller)` - Close a poll (only creator can do this)

### Voting
- `vote_with_payment(voter, poll_id, option_index, token)` - Cast a vote with 0.1 XLM payment
  - `option_index`: 0 for Option A, 1 for Option B

### View Functions
- `get_poll(poll_id)` - Get poll details
- `get_poll_count()` - Get total number of polls
- `get_vote_count(poll_id)` - Get (option_a_votes, option_b_votes)
- `get_results(poll_id)` - Get full results with labels and totals
- `has_voted(poll_id, voter)` - Check if an address has voted
- `get_voter_choice(poll_id, voter)` - Get which option a voter chose
- `get_votes(poll_id)` - Get all vote records
- `get_vote_cost()` - Returns 0.1 XLM (1000000 stroops)

## Key Features

### Pay-to-Vote Mechanism
- Each vote requires a 0.1 XLM payment
- Payment goes directly to the chosen option's wallet
- No middleman - funds go straight to the option

### Anti-Sybil
- One vote per wallet address per poll
- Votes are recorded on-chain and can't be duplicated

### Time-Limited Polls (Optional)
- Polls can have a duration in seconds
- After expiry, no new votes can be cast

### Transparent Results
- All votes are recorded on the blockchain
- Anyone can verify vote counts by checking transactions

## Building

```bash
cd paytovote/contracts/paytovote
make build
```

## Testing

```bash
make test
```

## Project Structure

```
paytovote/
├── Cargo.toml                      # Workspace configuration
├── contracts/
│   └── paytovote/
│       ├── Cargo.toml              # Contract dependencies
│       ├── Makefile                # Build commands
│       └── src/
│           ├── lib.rs              # Main contract code
│           └── test.rs             # Unit tests
└── README.md                       # This file
```

## Example Usage

### Create a Poll
```rust
let poll_id = client.create_poll(
    &creator,
    &String::from_str(&env, "Pizza or Tacos?"),
    &String::from_str(&env, "Which do you prefer?"),
    &String::from_str(&env, "Pizza"),
    &pizza_wallet_address,
    &String::from_str(&env, "Tacos"),
    &tacos_wallet_address,
    &3600u64, // Poll lasts 1 hour
);
```

### Cast a Vote
```rust
// Vote for Pizza (Option A)
client.vote_with_payment(
    &voter,
    &poll_id,
    &0u32, // 0 = Option A, 1 = Option B
    &token_address,
);
```

### Check Results
```rust
let results = client.get_results(&poll_id);
// Returns:
// - option_a_votes: number of votes for Option A
// - option_b_votes: number of votes for Option B
// - option_a_label: "Pizza"
// - option_b_label: "Tacos"
// - total_votes: total number of votes
// - total_value: total XLM collected (votes * 0.1 XLM)
// - is_active: whether poll is still open
```

## Use Cases

- **Community Governance** - Let token holders vote on proposals
- **Content Curation** - Pay to boost content you like
- **Prediction Markets** - Vote on outcomes with real value at stake
- **Charity Voting** - Donate to your preferred cause
- **Event Planning** - Crowdsource preferences with skin in the game

## Technical Details

- Built with **Soroban SDK v25**
- Vote cost: **1,000,000 stroops** (0.1 XLM)
- Storage: Uses instance storage for poll data
- Authorization: Uses `require_auth()` for security

---

## Full Stack Integration

The PayToVote project now includes a complete frontend application built with Next.js, TypeScript, and Tailwind CSS, following the reference structure from the splitpay project.

### Project Structure

```
paytovote/
├── contracts/
│   └── paytovote/
│       ├── src/
│       │   ├── lib.rs          # Smart contract
│       │   └── test.rs         # Tests
│       └── Cargo.toml
├── frontend/                    # 🆕 Next.js frontend
│   ├── app/
│   │   ├── layout.tsx          # Main layout
│   │   ├── page.tsx            # Dashboard page
│   │   └── globals.css         # Global styles
│   ├── components/
│   │   ├── WalletConnect.tsx   # Wallet integration
│   │   ├── PollCard.tsx        # Poll cards
│   │   ├── CreatePollModal.tsx # Create poll dialog
│   │   ├── PollDetail.tsx      # Poll detail view
│   │   └── ui/                 # UI components
│   ├── lib/
│   │   ├── stellar.ts          # Stellar utilities
│   │   └── utils.ts            # Helper functions
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── .env.local.example        # Environment example
├── client-examples/
│   └── client.js               # JS client example
├── Cargo.toml                   # Workspace config
└── README.md                    # This file
```

### Frontend Features

#### 🎨 Dashboard
- **Wallet Connection**: Freighter wallet integration
- **Poll Gallery**: Grid view of all active polls
- **Create Poll**: Modal dialog with form validation
- **Real-time Results**: Live vote counts and statistics
- **Responsive Design**: Mobile-friendly interface

#### 🗳️ Voting Interface
- **Payment Integration**: 0.1 XLM automatically sent to option wallet
- **Transaction Signing**: Secure approval via Freighter
- **Vote Confirmation**: Real-time blockchain confirmation
- **Anti-Double-Voting**: Check if user already voted

#### 📊 Poll Details
- **Option A/B Progress**: Visual progress bars with percentages
- **Recent Votes**: List of last 10 votes with timestamps
- **Vote History**: Complete voting record on-chain
- **Poll Actions**: Close poll (creator only)
- **Winner Display**: Highlighted winner when poll ends

#### 💰 Economics Display
- **Total Votes**: Number of votes cast
- **Total Value**: XLM accumulated (votes × 0.1 XLM)
- **Vote Cost**: Displayed as 0.1 XLM per vote

### Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | Next.js 14, TypeScript, React 18 |
| Styling | Tailwind CSS, Radix UI |
| Blockchain | @stellar/stellar-sdk v11.1.0 |
| Wallet | @stellar/freighter-api v1.7.1 |
| Icons | Lucide React |
| UI Components | class-variance-authority, clsx |

### Getting Started

#### 1. Install Dependencies

```bash
cd frontend
npm install
```

#### 2. Configure Environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_CONTRACT_ID=YOUR_CONTRACT_ID_HERE
NEXT_PUBLIC_TOKEN_ID=YOUR_TOKEN_ID_HERE
NEXT_PUBLIC_NETWORK=testnet
NEXT_PUBLIC_HORIZON_URL=https://horizon-testnet.stellar.org
NEXT_PUBLIC_SOROBAN_URL=https://soroban-testnet.stellar.org
```

#### 3. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

### Frontend Components

#### WalletConnect Component
Handles Freighter wallet connection with:
- Wallet detection
- Permission requests
- Address display with truncation
- Disconnect functionality

#### PollCard Component
Display card showing:
- Poll title and description
- Option labels with vote counts
- Progress bars with percentages
- Total votes and time remaining
- Active/closed status badge

#### CreatePollModal Component
Modal dialog with:
- Title and description fields
- Option labels (A/B)
- Optional wallet addresses for each option
- Duration in hours (optional)
- Form validation
- Submission handling

#### PollDetail Component
Detailed poll view with:
- Complete poll information
- Real-time results with progress bars
- Vote casting interface (if active and not voted)
- Recent votes list
- Poll statistics
- Close poll button (creator only)
- Winner badge (when closed)

### Smart Contract Frontend Integration

The frontend integrates with the Soroban smart contract through:

1. **Stellar SDK**: Initialize Stellar servers
   ```typescript
   const server = new StellarSDK.rpc.Server(SOROBAN_URL);
   ```

2. **Contract Calls**: Build transaction operations
   ```typescript
   const operation = contract.call(
     'vote_with_payment',
     ...params
   );
   ```

3. **Transaction Building**: Create and sign transactions
   ```typescript
   const tx = new StellarSDK.TransactionBuilder(account, {...})
     .addOperation(operation)
     .build();
   ```

4. **Freighter Integration**: Sign transactions
   ```typescript
   const { signedTxXdr } = await signTransaction(txXDR, { networkPassphrase });
   ```

5. **Result Simulation**: Simulate before submitting
   ```typescript
   const simulated = await server.simulateTransaction(tx);
   ```

### Testing

Run contract tests:
```bash
cd contracts/paytovote
cargo test
```

Run frontend:
```bash
cd frontend
npm run dev
```

Visit dashboard and test:
1. Connect wallet
2. Create a poll
3. Cast votes from different accounts
4. Close the poll
5. Verify transactions on StellarExpert

---

## API Reference

### Contract Methods

#### Create Poll
```rust
pub fn create_poll(
    env: Env,
    creator: Address,
    title: String,
    description: String,
    option_a_label: String,
    option_a_wallet: Address,
    option_b_label: String,
    option_b_wallet: Address,
    duration_seconds: u64,
) -> u64
```

#### Vote with Payment
```rust
pub fn vote_with_payment(
    env: Env,
    voter: Address,
    poll_id: u64,
    option_index: u32, // 0 or 1
    token: Address, // XLM token address
)
```

#### Get Results
```rust
pub fn get_results(env: Env, poll_id: u64) -> PollResults
```

### Frontend Types

```typescript
interface Poll {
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

interface PollResults {
  option_a_votes: number;
  option_b_votes: number;
  option_a_label: string;
  option_b_label: string;
  total_votes: number;
  total_value: string;
  is_active: boolean;
}
```

---

## Deployed Contract

### Testnet

- **Contract ID**: `YOUR_DEPLOYED_CONTRACT_ID`
- **Token ID**: `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- **Explorer**: [StellarExpert Testnet](https://stellar.expert/explorer/testnet)
- **RPC**: `https://soroban-testnet.stellar.org`

Verify deployment:
```bash
soroban contract read \
  --id YOUR_CONTRACT_ID \
  --rpc-url https://soroban-testnet.stellar.org \
  --key YOUR_KEY
```

---

## Troubleshooting

### Common Issues

**"Failed to connect wallet"**
- Ensure Freighter extension is installed
- Check network is set to Testnet
- Accept site connection in Freighter

**"Transaction failed"**
- Check you have sufficient XLM (> 0.1 for voting)
- Verify contract ID in `.env.local`
- Ensure correct network passphrase

**"Poll not found"**
- Contract may not be initialized
- Poll ID might be invalid
- Try reloading the page

**"Option wallets must be different"**
- Ensure Option A and B wallets are different addresses
- Optional: Leave empty to use your address

---

## Security

### Smart Contract Security
- ✅ All payments verified on-chain
- ✅ No reentrancy (Soroban prevents)
- ✅ Input validation for all parameters
- ✅ Proper authorization checks
- ✅ Integer arithmetic (no floating point)
- ✅ Storage rent accounted for

### Frontend Security
- ✅ Transaction signing via Freighter
- ✅ No private keys exposed
- ✅ Input sanitization
- ✅ Error handling for failures
- ✅ Network validation

---

## License

MIT License - see LICENSE file for details.

---

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Make changes and add tests
4. Run tests: `cargo test` and `npm test`
5. Commit: `git commit -am 'Add feature'`
6. Push: `git push origin feature-name`
7. Create pull request

---

**Built with ❤️ on Stellar**
