"use client";

import { useState, useEffect } from "react";
import { useWeb3 } from "@/context/Web3Context";
import { formatAddress, formatTimestamp, ROLES } from "@/lib/contractConfig";
import { ethers } from "ethers";

export default function DashboardPage() {
  const { contract, isConnected, isAdmin, account, userProfile } = useWeb3();
  const [stats, setStats] = useState({ products: 0, certificates: 0, checkpoints: 0, users: 0 });
  const [recentProducts, setRecentProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [errorDetails, setErrorDetails] = useState(null);

  useEffect(() => {
    async function loadData() {
      // Use Read-Only Provider (Direct RPC) to bypass MetaMask caching issues
      // This ensures dashboard loads even if wallet is locked/weird
      const rpcUrl = "http://127.0.0.1:8545"; // Hardhat Local
      if (!process.env.NEXT_PUBLIC_CONTRACT_ADDRESS) return;

      try {
        const provider = new ethers.JsonRpcProvider(rpcUrl);
        // We can import CONTRACT_ABI if needed, or just define minimal ABI
        const readContract = new ethers.Contract(
          process.env.NEXT_PUBLIC_CONTRACT_ADDRESS, 
          [
            "function getSystemStats() view returns (uint256, uint256, uint256, uint256)",
            "function getProduct(uint256) view returns (tuple(uint256 id, string name, string description, string ipfsCID, address producer, uint256 registeredAt, bool isActive))",
            "function verifyProduct(uint256) view returns (bool, uint256, address, uint256)"
          ], 
          provider
        );

        const [totalProducts, totalCerts, totalCheckpoints, totalUsers] = await readContract.getSystemStats();
        setStats({
          products: Number(totalProducts),
          certificates: Number(totalCerts),
          checkpoints: Number(totalCheckpoints),
          users: Number(totalUsers),
        });

        // Load recent products (last 5)
        const count = Number(totalProducts);
        const products = [];
        for (let i = count; i > Math.max(0, count - 5); i--) {
          const p = await readContract.getProduct(i);
          const [isValid] = await readContract.verifyProduct(i);
          products.push({ ...p, id: Number(p.id), isValid });
        }
        setRecentProducts(products);
        setErrorDetails(null);
      } catch (err) {
        console.error("Failed to load dashboard data (RPC):", err);
        // Fallback to contract from context if RPC fails (e.g. CORS)
        if (contract) {
             // ... previous logic could be here, but let's stick to RPC
        }
        
        setErrorDetails({
            message: err.message,
            address: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS,
            codeLength: "Check RPC Connection",
            chainId: "31337 (Target)"
        });
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [contract]); // Re-run if contract changes (e.g. account switch), though RPC doesn't care about account

  return (
    <>
      {/* Hero Section */}
      <div className="page-header fade-in-up">
        <h1>🕌 HalalChain Dashboard</h1>
        <p>Sistem pelacakan sertifikasi halal terdesentralisasi yang menjamin integritas data secara real-time</p>
      </div>

      {!isConnected && (
        <div className="glass-card fade-in-up fade-in-up-delay-1" style={{ textAlign: "center", padding: "3rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🦊</div>
          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Connect Your Wallet</h2>
          <p style={{ color: "var(--text-secondary)", maxWidth: 480, margin: "0 auto" }}>
            Hubungkan MetaMask untuk melihat data sertifikasi halal dan berinteraksi dengan smart contract
          </p>
        </div>
      )}

      {errorDetails && (
        <div className="glass-card fade-in-up" style={{ border: "1px solid #ef4444", background: "rgba(239, 68, 68, 0.1)" }}>
           <h3 style={{ color: "#ef4444" }}>⚠️ Blockchain Connection Error</h3>
           <p>Gagal terhubung ke Smart Contract. Data debugging:</p>
           <ul style={{ fontSize: "0.9rem", marginTop: "0.5rem", fontFamily: "monospace" }}>
             <li><strong>Error:</strong> {errorDetails.message}</li>
             <li><strong>Target Address:</strong> {errorDetails.address}</li>
             <li><strong>Code Length at Address:</strong> {errorDetails.codeLength} (Harusnya {">"} 2)</li>
             <li><strong>Chain ID:</strong> {errorDetails.chainId}</li>
           </ul>
           <p style={{ marginTop: "1rem", fontSize: "0.9rem" }}>
             <strong>Solusi:</strong> 
             1. Pastikan `npx hardhat node` jalan. <br/>
             2. Reset MetaMask (Settings -&gt; Advanced -&gt; Clear Activity Tab Data). <br/>
             3. Pastikan network di MetaMask adalah Localhost 8545 (Chain ID 31337).
           </p>
        </div>
      )}

      {isConnected && (
        <>
          {/* Stats */}
          <div className="stats-grid fade-in-up fade-in-up-delay-1">
            <div className="stat-card">
              <div className="stat-icon green">📦</div>
              <div className="stat-info">
                <h3>Total Produk</h3>
                <div className="stat-value">{stats.products}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon blue">📜</div>
              <div className="stat-info">
                <h3>Total Sertifikat</h3>
                <div className="stat-value">{stats.certificates}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon purple">🔗</div>
              <div className="stat-info">
                <h3>Checkpoint</h3>
                <div className="stat-value">{stats.checkpoints}</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon amber">👥</div>
              <div className="stat-info">
                <h3>Total Users</h3>
                <div className="stat-value">{stats.users}</div>
              </div>
            </div>
          </div>

          {/* User Info Card */}
          {userProfile && (
            <div className="glass-card fade-in-up fade-in-up-delay-2" style={{ marginBottom: "1.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: "linear-gradient(135deg, var(--green-primary), var(--green-secondary))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.25rem", color: "#000", fontWeight: 700 }}>
                  {userProfile.name ? userProfile.name[0].toUpperCase() : "?"}
                </div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>{userProfile.name || "Unregistered"}</h3>
                  <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {userProfile.organization || formatAddress(account)}
                  </p>
                </div>
                <span className={`badge ${userProfile.roleName?.toLowerCase()}`}>
                  {userProfile.roleName}
                </span>
              </div>
            </div>
          )}

          {/* Recent Products */}
          <div className="section-divider fade-in-up fade-in-up-delay-3">
            <h2>📦 Produk Terbaru</h2>
          </div>

          {loading ? (
            <div className="loading-container">
              <span className="loading-spinner"></span>
              <span>Loading...</span>
            </div>
          ) : recentProducts.length === 0 ? (
            <div className="empty-state fade-in-up fade-in-up-delay-3">
              <div className="empty-icon">📦</div>
              <h3>Belum Ada Produk</h3>
              <p>Produk yang terdaftar akan muncul di sini</p>
            </div>
          ) : (
            <div className="content-grid fade-in-up fade-in-up-delay-3">
              {recentProducts.map((product) => (
                <div key={Number(product.id)} className="product-card">
                  <div className="card-header">
                    <h3>{product.name}</h3>
                    <span className={`badge ${product.isValid ? "approved" : "pending"}`}>
                      {product.isValid ? "✅ Tersertifikasi" : "⏳ Belum Sertifikasi"}
                    </span>
                  </div>
                  <div className="card-body">
                    <p>{product.description}</p>
                    <p className="label">
                      Producer: {formatAddress(product.producer)}
                    </p>
                    <p className="label">
                      Terdaftar: {formatTimestamp(product.registeredAt)}
                    </p>
                  </div>
                  <div className="card-footer">
                    <span className={`badge ${product.isActive ? "approved" : "revoked"}`}>
                      {product.isActive ? "Active" : "Inactive"}
                    </span>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      ID: #{Number(product.id)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
