"use client";

import { useWeb3 } from "@/context/Web3Context";
import { formatAddress } from "@/lib/contractConfig";

export default function WalletButton() {
  const { account, isConnecting, isConnected, userProfile, connect, disconnect } = useWeb3();

  if (isConnecting) {
    return (
      <button className="wallet-btn" disabled>
        <span className="loading-spinner"></span>
        Connecting...
      </button>
    );
  }

  if (isConnected) {
    return (
      <button className="wallet-btn connected" onClick={disconnect}>
        <span className="address">{formatAddress(account)}</span>
        {userProfile && userProfile.roleName !== "None" && (
          <span className="role-badge">{userProfile.roleName}</span>
        )}
      </button>
    );
  }

  return (
    <button className="wallet-btn" onClick={connect}>
      🦊 Connect Wallet
    </button>
  );
}
