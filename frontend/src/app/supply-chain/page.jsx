"use client";

import { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "@/context/Web3Context";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import FileUpload from "@/components/FileUpload";
import { formatAddress, formatTimestamp } from "@/lib/contractConfig";
import { uploadJSONToIPFS } from "@/lib/ipfs";

export default function SupplyChainPage() {
  const { contract, account, isConnected, userRole } = useWeb3();
  const toast = useToast();
  const [productId, setProductId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [checkpoints, setCheckpoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ location: "", action: "", notes: "", ipfsCID: "" });

  const actionOptions = ["Diproduksi", "Dikemas", "Diinspeksi", "Dikirim", "Diterima", "Disimpan", "Didistribusikan", "Dijual"];

  const loadCheckpoints = useCallback(async () => {
    if (!contract || !productId) return;
    setLoading(true);
    try {
      const product = await contract.getProduct(parseInt(productId));
      setSelectedProduct({
        id: Number(product.id),
        name: product.name,
        description: product.description,
        producer: product.producer,
        isActive: product.isActive,
      });

      const cpIds = await contract.getProductCheckpoints(parseInt(productId));
      const items = [];
      for (const id of cpIds) {
        const cp = await contract.getCheckpoint(Number(id));
        items.push({
          id: Number(cp.id),
          productId: Number(cp.productId),
          location: cp.location,
          action: cp.action,
          actor: cp.actor,
          timestamp: Number(cp.timestamp),
          ipfsCID: cp.ipfsCID,
          notes: cp.notes,
        });
      }
      setCheckpoints(items);
    } catch (err) {
      console.error(err);
      toast.error("Error", "Produk tidak ditemukan atau terjadi kesalahan");
      setSelectedProduct(null);
      setCheckpoints([]);
    } finally {
      setLoading(false);
    }
  }, [contract, productId, toast]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (productId) loadCheckpoints();
  };

  const handleAddCheckpoint = async (e) => {
    e.preventDefault();
    if (!contract) return;
    setSubmitting(true);
    try {
      let ipfsCID = form.ipfsCID;
      if (!ipfsCID) {
        const cpData = {
          productId,
          location: form.location,
          action: form.action,
          notes: form.notes,
          actor: account,
          timestamp: new Date().toISOString(),
        };
        const result = await uploadJSONToIPFS(cpData, `Checkpoint-${productId}-${form.action}`);
        ipfsCID = result.success ? result.ipfsHash : "pending-ipfs";
      }
      const tx = await contract.addCheckpoint(
        parseInt(productId),
        form.location,
        form.action,
        ipfsCID,
        form.notes
      );
      toast.info("Transaction Sent", "Menunggu konfirmasi...");
      await tx.wait();
      toast.success("Checkpoint Ditambahkan!", `${form.action} di ${form.location}`);
      setShowModal(false);
      setForm({ location: "", action: "", notes: "", ipfsCID: "" });
      await loadCheckpoints();
    } catch (err) {
      console.error(err);
      toast.error("Gagal", err.reason || err.message || "Gagal menambahkan checkpoint");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header fade-in-up">
        <h1>🔗 Supply Chain Tracking</h1>
        <p>Lacak perjalanan produk halal dari produksi hingga konsumen</p>
      </div>

      {/* Search */}
      <div className="glass-card fade-in-up fade-in-up-delay-1" style={{ marginBottom: "2rem" }}>
        <form onSubmit={handleSearch} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            className="form-control"
            type="number"
            min="1"
            placeholder="Masukkan Product ID..."
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          />
          <button type="submit" className="btn btn-primary" disabled={!productId || loading}>
            {loading ? <><span className="loading-spinner"></span> Loading...</> : "🔍 Lacak Produk"}
          </button>
        </form>
      </div>

      {/* Product Info */}
      {selectedProduct && (
        <div className="glass-card fade-in-up" style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                📦 {selectedProduct.name}
              </h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                {selectedProduct.description} | Producer: {formatAddress(selectedProduct.producer)}
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
              <span className={`badge ${selectedProduct.isActive ? "approved" : "revoked"}`}>
                {selectedProduct.isActive ? "Active" : "Inactive"}
              </span>
              {userRole > 0 && selectedProduct.isActive && (
                <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
                  ➕ Tambah Checkpoint
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      {selectedProduct && (
        <>
          <div className="section-divider fade-in-up">
            <h2>📍 Riwayat Supply Chain</h2>
          </div>

          {checkpoints.length === 0 ? (
            <div className="empty-state fade-in-up">
              <div className="empty-icon">📍</div>
              <h3>Belum Ada Checkpoint</h3>
              <p>Checkpoint supply chain akan muncul di sini</p>
            </div>
          ) : (
            <div className="timeline fade-in-up">
              {checkpoints.map((cp, idx) => (
                <div key={cp.id} className="timeline-item">
                  <div className="timeline-dot"></div>
                  <div className="timeline-content">
                    <h4>{cp.action}</h4>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                      📍 {cp.location}
                    </p>
                    {cp.notes && (
                      <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
                        📝 {cp.notes}
                      </p>
                    )}
                    <div className="timeline-meta">
                      <span>👤 {formatAddress(cp.actor)}</span>
                      <span>🕐 {formatTimestamp(cp.timestamp)}</span>
                      {cp.ipfsCID && cp.ipfsCID !== "pending-ipfs" && (
                        <span>📄 IPFS: {cp.ipfsCID.slice(0, 12)}...</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Add Checkpoint Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Tambah Checkpoint">
        <form onSubmit={handleAddCheckpoint}>
          <div className="form-group">
            <label>Aksi / Aktivitas *</label>
            <select
              className="form-control"
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value })}
              required
            >
              <option value="">Pilih aktivitas...</option>
              {actionOptions.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Lokasi *</label>
            <input
              className="form-control"
              placeholder="Contoh: Jakarta, Indonesia"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Catatan</label>
            <textarea
              className="form-control"
              placeholder="Catatan tambahan..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <FileUpload
            label="Upload Bukti / Evidence (opsional)"
            onUploaded={(cid) => setForm({ ...form, ipfsCID: cid })}
          />
          <div className="modal-footer" style={{ padding: "1rem 0 0", border: "none" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !form.action || !form.location}>
              {submitting ? <><span className="loading-spinner"></span> Mengirim...</> : "Tambah Checkpoint"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
