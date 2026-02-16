"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, ROLES, SUPPORTED_CHAINS } from "@/lib/contractConfig";

const Web3Context = createContext(null);

export function Web3Provider({ children }) {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [userRole, setUserRole] = useState(0);
  const [userProfile, setUserProfile] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  const targetChainId = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "31337");

  const loadUserProfile = useCallback(async (contractInstance, address) => {
    const fetchProfile = async (contractToUse) => {
      const profile = await contractToUse.getUserProfile(address);
      setUserRole(Number(profile.role));
      setUserProfile({
        address: profile.userAddress,
        role: Number(profile.role),
        roleName: ROLES[Number(profile.role)],
        name: profile.name,
        organization: profile.organization,
        registeredAt: Number(profile.registeredAt),
        isActive: profile.isActive,
      });
      return true;
    };

    try {
      // 1. Try with injected provider (MetaMask)
      await fetchProfile(contractInstance);
    } catch (err) {
      console.warn("Primary profile fetch failed, trying fallback RPC...", err);
      // 2. Fallback: Direct RPC for Localhost (bypassing MetaMask cache)
      try {
        if (CONTRACT_ADDRESS && (process.env.NEXT_PUBLIC_CHAIN_ID === "31337" || !process.env.NEXT_PUBLIC_CHAIN_ID)) {
             const rpcProvider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
             const readContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, rpcProvider);
             await fetchProfile(readContract);
             console.log("Fallback RPC profile fetch success!");
        } else {
            throw err;
        }
      } catch (fallbackErr) {
          console.error("Failed to load user profile (Both methods):", fallbackErr);
          setUserRole(0);
          setUserProfile(null);
      }
    }
  }, []);

  const setupContract = useCallback(async (signerInstance) => {
    if (!CONTRACT_ADDRESS) {
      console.error("Contract address missing!");
      setError("Contract address not configured");
      return null;
    }
    console.log("Connecting to contract at:", CONTRACT_ADDRESS);
    const contractInstance = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signerInstance);
    setContract(contractInstance);
    return contractInstance;
  }, []);

  const connect = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) {
      setError("MetaMask belum terinstall! Silakan install MetaMask terlebih dahulu.");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await browserProvider.send("eth_requestAccounts", []);
      const network = await browserProvider.getNetwork();
      const currentChainId = Number(network.chainId);

      // Check if on correct network
      if (currentChainId !== targetChainId) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: `0x${targetChainId.toString(16)}` }],
          });
        } catch (switchError) {
          // Chain not added to MetaMask, try adding it
          if (switchError.code === 4902) {
            const chain = SUPPORTED_CHAINS[targetChainId];
            if (chain) {
              await window.ethereum.request({
                method: "wallet_addEthereumChain",
                params: [{
                  chainId: `0x${targetChainId.toString(16)}`,
                  chainName: chain.name,
                  rpcUrls: [chain.rpcUrl],
                  blockExplorerUrls: chain.explorer ? [chain.explorer] : [],
                }],
              });
            }
          } else {
            throw switchError;
          }
        }
      }

      const newProvider = new ethers.BrowserProvider(window.ethereum);
      const newSigner = await newProvider.getSigner();
      const address = accounts[0];

      setProvider(newProvider);
      setSigner(newSigner);
      setAccount(address);
      setChainId(targetChainId);

      const contractInstance = await setupContract(newSigner);
      if (contractInstance) {
        await loadUserProfile(contractInstance, address);
      }
    } catch (err) {
      console.error("Connection failed:", err);
      setError(err.message || "Gagal terhubung ke MetaMask");
    } finally {
      setIsConnecting(false);
    }
  }, [targetChainId, setupContract, loadUserProfile]);

  const disconnect = useCallback(() => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContract(null);
    setChainId(null);
    setUserRole(0);
    setUserProfile(null);
    setError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (contract && account) {
      await loadUserProfile(contract, account);
    }
  }, [contract, account, loadUserProfile]);

  // Listen for account/chain changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else if (accounts[0] !== account) {
        connect();
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [account, connect, disconnect]);

  const value = {
    account,
    provider,
    signer,
    contract,
    chainId,
    userRole,
    userProfile,
    isConnecting,
    error,
    connect,
    disconnect,
    refreshProfile,
    isAdmin: userRole === 3,
    isAuditor: userRole === 2,
    isProducer: userRole === 1,
    isConnected: !!account,
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 must be used within a Web3Provider");
  }
  return context;
}
