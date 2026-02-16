"use client";

import { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "@/context/Web3Context";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import FileUpload from "@/components/FileUpload";
import { formatAddress, formatTimestamp, ROLES, ROLE_VALUES } from "@/lib/contractConfig";
import { uploadJSONToIPFS } from "@/lib/ipfs";

export default function ProductsPage() {
  const { contract, account, isConnected, isProducer, isAdmin, isAuditor } = useWeb3();
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", ipfsCID: "" });

  const loadProducts = useCallback(async () => {
    if (!contract) { setLoading(false); return; }
    try {
      const count = Number(await contract.productCount());
      const items = [];
      for (let i = count; i > 0; i--) {
        const p = await contract.getProduct(i);
        const [isValid, certId] = await contract.verifyProduct(i);
        items.push({
          id: Number(p.id),
          name: p.name,
          description: p.description,
          ipfsCID: p.ipfsCID,
          producer: p.producer,
          registeredAt: Number(p.registeredAt),
          isActive: p.isActive,
          isValid,
          certId: Number(certId),
        });
      }
      setProducts(items);
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contract) return;
    setSubmitting(true);
    try {
      let ipfsCID = form.ipfsCID;
      if (!ipfsCID) {
        const metadata = {
          name: form.name,
          description: form.description,
          registeredBy: account,
          timestamp: new Date().toISOString(),
        };
        const result = await uploadJSONToIPFS(metadata, `Product: ${form.name}`);
        if (result.success) {
          ipfsCID = result.ipfsHash;
        } else {
          ipfsCID = "pending-ipfs-upload";
        }
      }
      const tx = await contract.registerProduct(form.name, form.description, ipfsCID);
      toast.info("Transaction Sent", "Menunggu konfirmasi blockchain...");
      await tx.wait();
      toast.success("Produk Terdaftar!", `${form.name} berhasil didaftarkan`);
      setShowModal(false);
      setForm({ name: "", description: "", ipfsCID: "" });
      await loadProducts();
    } catch (err) {
      console.error(err);
      toast.error("Gagal", err.reason || err.message || "Gagal mendaftarkan produk");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header fade-in-up">
        <h1>📦 Manajemen Produk</h1>
        <p>Daftarkan dan kelola produk halal Anda di blockchain</p>
      </div>

      <div className="action-bar fade-in-up fade-in-up-delay-1">
        <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          {products.length} produk terdaftar
        </span>
        {isProducer && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            ➕ Daftarkan Produk
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-container"><span className="loading-spinner"></span><span>Loading...</span></div>
      ) : products.length === 0 ? (
        <div className="empty-state fade-in-up fade-in-up-delay-2">
          <div className="empty-icon">📦</div>
          <h3>Belum Ada Produk</h3>
          <p>Produk yang terdaftar di blockchain akan muncul di sini</p>
        </div>
      ) : (
        <div className="content-grid fade-in-up fade-in-up-delay-2">
          {products.map((product) => (
            <div key={product.id} className="product-card">
              <div className="card-header">
                <h3>{product.name}</h3>
                <span className={`badge ${product.isValid ? "approved" : "pending"}`}>
                  {product.isValid ? "✅ Halal" : "⏳ Belum"}
                </span>
              </div>
              <div className="card-body">
                <p>{product.description || "Tidak ada deskripsi"}</p>
                <div style={{ marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <p className="label">Producer: {formatAddress(product.producer)}</p>
                  <p className="label">Terdaftar: {formatTimestamp(product.registeredAt)}</p>
                  <p className="label">IPFS: {product.ipfsCID ? product.ipfsCID.slice(0, 20) + "..." : "-"}</p>
                </div>
              </div>
              <div className="card-footer">
                <span className={`badge ${product.isActive ? "approved" : "revoked"}`}>
                  {product.isActive ? "Active" : "Inactive"}
                </span>
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontFamily: "monospace" }}>
                  ID #{product.id}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Product Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Daftarkan Produk Baru">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Nama Produk *</label>
            <input
              className="form-control"
              placeholder="Contoh: Ayam Halal Premium"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Deskripsi</label>
            <textarea
              className="form-control"
              placeholder="Deskripsi produk..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <FileUpload
            label="Upload Dokumen Produk (opsional)"
            onUploaded={(cid) => setForm({ ...form, ipfsCID: cid })}
          />
          {form.ipfsCID && (
            <p style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--green-primary)" }}>
              ✅ IPFS CID: {form.ipfsCID.slice(0, 30)}...
            </p>
          )}
          <div className="modal-footer" style={{ padding: "1rem 0 0", border: "none" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !form.name}>
              {submitting ? <><span className="loading-spinner"></span> Mendaftarkan...</> : "Daftarkan Produk"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
