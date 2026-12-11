# inheritKin frontend

Next.js (App Router) with Tailwind CSS v4. It talks to the `kin` Solana program on devnet through `@kin/sdk` and the Phantom wallet.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build
```

Use Phantom with Solana devnet turned on (Settings, Developer Settings, Testnet Mode). Get free test SOL at https://faucet.solana.com. Money in the app is test SOL.

Optional settings go in `.env.local` (see `.env.example`). The program must be deployed to devnet first: set `NEXT_PUBLIC_KIN_PROGRAM_ID` if you deployed your own copy.

The SDK is installed from `../contracts/sdk` with `pnpm add file:../contracts/sdk`. After changing the SDK or the program, run `pnpm add file:../contracts/sdk` again.
