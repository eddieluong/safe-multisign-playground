# Safe Multisig Playground

UI tối giản flow multisig của Safe trên Base Sepolia.

## Flow

1. **Connect ví** (RainbowKit) — phải là 1 owner của Safe
2. **Load Safe** — nhập địa chỉ Safe → app load owners/threshold/nonce/balance
3. **Propose transaction** — tạo + ký off-chain → đẩy lên Safe Transaction Service (không tốn gas)
4. **Confirm** — owner khác connect, vào lại app, ký pending tx
5. **Execute** — khi đủ threshold, bất kỳ owner nào cũng execute được on-chain

## Setup

```bash
cp .env.example .env.local
# Điền VITE_SAFE_API_KEY (lấy ở https://developer.safe.global)
# VITE_WC_PROJECT_ID optional (cloud.walletconnect.com)

npm install
npm run dev
```

## Test full flow

1. Tạo Safe trên Base Sepolia với ≥ 2 owners + threshold 2: https://app.safe.global
2. Nạp 1 ít Sepolia ETH vào Safe (faucet: https://www.alchemy.com/faucets/base-sepolia)
3. Connect owner A → propose 1 transfer 0.0001 ETH về ví bất kỳ
4. Disconnect, connect owner B → vào lại, load Safe → ấn Confirm trên pending tx đó
5. Ngay sau khi đủ threshold, nút **Execute on-chain** xuất hiện → ấn để gửi tx lên chain
6. Verify trên https://sepolia.basescan.org

## Files

- `src/wagmi.ts` — wagmi + RainbowKit config (Base Sepolia)
- `src/safe/clients.ts` — init `protocolKit` + `apiKit`
- `src/components/SafeInfo.tsx` — load Safe state
- `src/components/CreateTransaction.tsx` — propose flow
- `src/components/PendingTransactions.tsx` — list + confirm + execute
