"use client";

import { useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, formatAddress, formatTimestamp, CERT_STATUS } from "@/lib/contractConfig";

export default function VerifyPage() {
  const [productId, setProductId] = useState("");
  const [result, setResult] = useState(null);
  const [productInfo, setProductInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!productId) return;

    setLoading(true);
    setResult(null);
    setProductInfo(null);
    setError(null);

    try {
      // Use read-only provider — no wallet needed
      let provider;
      const chainId = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "31337");

      if (chainId === 31337) {
        provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
      } else if (chainId === 80002) {
        provider = new ethers.JsonRpcProvider("https://rpc-amoy.polygon.technology");
      } else {
        provider = new ethers.JsonRpcProvider("https://polygon-rpc.com");
      }

      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      // Get product info
      const product = await contract.getProduct(parseInt(productId));
      setProductInfo({
        id: Number(product.id),
        name: product.name,
        description: product.description,
        producer: product.producer,
        registeredAt: Number(product.registeredAt),
        isActive: product.isActive,
      });

      // Verify certificate
      const [isValid, certId, auditor, expiresAt] = await contract.verifyProduct(parseInt(productId));
      setResult({
        isValid,
        certId: Number(certId),
        auditor,
        expiresAt: Number(expiresAt),
      });

    } catch (err) {
      console.error(err);
      setError("Produk tidak ditemukan atau koneksi ke blockchain gagal. Pastikan contract sudah di-deploy.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="page-header fade-in-up" style={{ textAlign: "center" }}>
        <h1>✅ Verifikasi Sertifikat Halal</h1>
        <p>Cek keaslian sertifikasi halal produk secara publik — tanpa perlu wallet</p>
      </div>

      <div className="verify-container">
        {/* Search */}
        <form onSubmit={handleVerify} className="verify-search fade-in-up fade-in-up-delay-1">
          <input
            className="form-control"
            type="number"
            min="1"
            placeholder="Masukkan Product ID..."
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={loading || !productId}>
            {loading ? <><span className="loading-spinner"></span> Memeriksa...</> : "🔍 Verifikasi"}
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="glass-card fade-in-up" style={{ textAlign: "center", padding: "2rem" }}>
            <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>❌</div>
            <p style={{ color: "var(--status-revoked)" }}>{error}</p>
          </div>
        )}

        {/* Result */}
        {result && productInfo && (
          <div className="glass-card fade-in-up" style={{ padding: "2rem" }}>
            {/* Verification Status */}
            <div className="verify-result">
              <div className={`verify-icon ${result.isValid ? "valid" : "invalid"}`}>
                {result.isValid ? "✅" : "❌"}
              </div>
              <h2 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: "0.5rem" }}>
                {result.isValid ? "HALAL TERSERTIFIKASI" : "BELUM TERSERTIFIKASI"}
              </h2>
              <p style={{ color: "var(--text-secondary)", maxWidth: 400, margin: "0 auto" }}>
                {result.isValid
                  ? "Produk ini memiliki sertifikat halal yang masih berlaku dan valid di blockchain."
                  : "Produk ini tidak memiliki sertifikat halal yang valid saat ini."}
              </p>
            </div>

            {/* Product Details */}
            <div style={{ marginTop: "2rem", borderTop: "1px solid var(--border-primary)", paddingTop: "1.5rem" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1rem" }}>📦 Detail Produk</h3>
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <span className="label">Nama Produk</span>
                  <span style={{ fontWeight: 600 }}>{productInfo.name}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <span className="label">Producer</span>
                  <span style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{formatAddress(productInfo.producer)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <span className="label">Terdaftar</span>
                  <span>{formatTimestamp(productInfo.registeredAt)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                  <span className="label">Status Produk</span>
                  <span className={`badge ${productInfo.isActive ? "approved" : "revoked"}`}>
                    {productInfo.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>

            {/* Certificate Details */}
            {result.isValid && (
              <div style={{ marginTop: "1.5rem", borderTop: "1px solid var(--border-primary)", paddingTop: "1.5rem" }}>
                <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "1rem" }}>📜 Detail Sertifikat</h3>
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                    <span className="label">Certificate ID</span>
                    <span style={{ fontWeight: 600 }}>#{result.certId}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                    <span className="label">Auditor</span>
                    <span style={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{formatAddress(result.auditor)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                    <span className="label">Kedaluwarsa</span>
                    <span>{formatTimestamp(result.expiresAt)}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap" }}>
                    <span className="label">Status</span>
                    <span className="badge approved">✅ Valid</span>
                  </div>
                </div>
              </div>
            )}

            {/* Blockchain Proof */}
            <div style={{ marginTop: "1.5rem", padding: "1rem", background: "var(--green-subtle)", borderRadius: "var(--radius-sm)", textAlign: "center" }}>
              <p style={{ fontSize: "0.8rem", color: "var(--green-primary)", fontWeight: 500 }}>
                🔗 Data terverifikasi pada blockchain Polygon — tidak dapat dimanipulasi
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
