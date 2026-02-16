"use client";

import { useState, useEffect, useCallback } from "react";
import { useWeb3 } from "@/context/Web3Context";
import { useToast } from "@/components/Toast";
import Modal from "@/components/Modal";
import FileUpload from "@/components/FileUpload";
import { formatAddress, formatTimestamp, CERT_STATUS, CERT_STATUS_COLORS } from "@/lib/contractConfig";
import { uploadJSONToIPFS } from "@/lib/ipfs";

export default function CertificatesPage() {
  const { contract, account, isConnected, isAuditor, isAdmin } = useWeb3();
  const toast = useToast();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [showRevokeModal, setShowRevokeModal] = useState(false);
  const [selectedCert, setSelectedCert] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [issueForm, setIssueForm] = useState({ productId: "", notes: "", validDays: "365", ipfsCID: "" });
  const [revokeReason, setRevokeReason] = useState("");

  const loadCertificates = useCallback(async () => {
    if (!contract) { setLoading(false); return; }
    try {
      const count = Number(await contract.certificateCount());
      const items = [];
      for (let i = count; i > 0; i--) {
        const c = await contract.getCertificate(i);
        const status = Number(await contract.getCertificateStatus(i));
        let productName = "";
        try {
          const p = await contract.getProduct(Number(c.productId));
          productName = p.name;
        } catch (e) { /* ignore */ }
        items.push({
          id: Number(c.id),
          productId: Number(c.productId),
          productName,
          auditor: c.auditor,
          ipfsCID: c.ipfsCID,
          notes: c.notes,
          issuedAt: Number(c.issuedAt),
          expiresAt: Number(c.expiresAt),
          status,
        });
      }
      setCertificates(items);
    } catch (err) {
      console.error("Failed to load certificates:", err);
    } finally {
      setLoading(false);
    }
  }, [contract]);

  useEffect(() => { loadCertificates(); }, [loadCertificates]);

  const getStatusLabel = (status) => CERT_STATUS[status] || "Unknown";
  const getStatusClass = (status) => {
    const map = { 0: "pending", 1: "approved", 2: "revoked", 3: "expired" };
    return map[status] || "";
  };

  const handleIssueCertificate = async (e) => {
    e.preventDefault();
    if (!contract) return;
    setSubmitting(true);
    try {
      let ipfsCID = issueForm.ipfsCID;
      if (!ipfsCID) {
        const certData = {
          productId: issueForm.productId,
          notes: issueForm.notes,
          validDays: issueForm.validDays,
          issuedBy: account,
          timestamp: new Date().toISOString(),
          type: "halal-certificate",
        };
        const result = await uploadJSONToIPFS(certData, `Cert-Product-${issueForm.productId}`);
        ipfsCID = result.success ? result.ipfsHash : "pending-ipfs";
      }
      const tx = await contract.issueCertificate(
        parseInt(issueForm.productId),
        ipfsCID,
        issueForm.notes,
        parseInt(issueForm.validDays)
      );
      toast.info("Transaction Sent", "Menunggu konfirmasi...");
      await tx.wait();
      toast.success("Sertifikat Diterbitkan!", "Sertifikat halal berhasil disimpan di blockchain");
      setShowIssueModal(false);
      setIssueForm({ productId: "", notes: "", validDays: "365", ipfsCID: "" });
      await loadCertificates();
    } catch (err) {
      console.error(err);
      toast.error("Gagal", err.reason || err.message || "Gagal menerbitkan sertifikat");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    if (!contract || !selectedCert) return;
    setSubmitting(true);
    try {
      const tx = await contract.revokeCertificate(selectedCert.id, revokeReason);
      toast.info("Transaction Sent", "Menunggu konfirmasi...");
      await tx.wait();
      toast.success("Sertifikat Direvoke", "Sertifikat berhasil dicabut");
      setShowRevokeModal(false);
      setRevokeReason("");
      setSelectedCert(null);
      await loadCertificates();
    } catch (err) {
      console.error(err);
      toast.error("Gagal", err.reason || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="page-header fade-in-up">
        <h1>📜 Sertifikat Halal</h1>
        <p>Kelola sertifikasi halal produk dengan transparansi penuh di blockchain</p>
      </div>

      <div className="action-bar fade-in-up fade-in-up-delay-1">
        <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          {certificates.length} sertifikat diterbitkan
        </span>
        {isAuditor && (
          <button className="btn btn-primary" onClick={() => setShowIssueModal(true)}>
            📜 Terbitkan Sertifikat
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-container"><span className="loading-spinner"></span><span>Loading...</span></div>
      ) : certificates.length === 0 ? (
        <div className="empty-state fade-in-up fade-in-up-delay-2">
          <div className="empty-icon">📜</div>
          <h3>Belum Ada Sertifikat</h3>
          <p>Sertifikat halal yang diterbitkan oleh auditor akan muncul di sini</p>
        </div>
      ) : (
        <div className="content-grid fade-in-up fade-in-up-delay-2">
          {certificates.map((cert) => (
            <div key={cert.id} className="cert-card">
              <div className="card-header">
                <h3>Sertifikat #{cert.id}</h3>
                <span className={`badge ${getStatusClass(cert.status)}`}>
                  {getStatusLabel(cert.status)}
                </span>
              </div>
              <div className="card-body">
                <p style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: "0.25rem" }}>
                  📦 {cert.productName || `Product #${cert.productId}`}
                </p>
                {cert.notes && <p>📝 {cert.notes}</p>}
                <div style={{ marginTop: "0.75rem", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                  <p className="label">Auditor: {formatAddress(cert.auditor)}</p>
                  <p className="label">Diterbitkan: {formatTimestamp(cert.issuedAt)}</p>
                  <p className="label">Kedaluwarsa: {formatTimestamp(cert.expiresAt)}</p>
                </div>
              </div>
              <div className="card-footer">
                {cert.status === 1 && (isAuditor || isAdmin) && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => { setSelectedCert(cert); setShowRevokeModal(true); }}
                  >
                    🚫 Revoke
                  </button>
                )}
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontFamily: "monospace" }}>
                  Product #{cert.productId}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Issue Certificate Modal */}
      <Modal isOpen={showIssueModal} onClose={() => setShowIssueModal(false)} title="Terbitkan Sertifikat Halal">
        <form onSubmit={handleIssueCertificate}>
          <div className="form-group">
            <label>Product ID *</label>
            <input
              className="form-control"
              type="number"
              min="1"
              placeholder="Masukkan ID produk"
              value={issueForm.productId}
              onChange={(e) => setIssueForm({ ...issueForm, productId: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Catatan Sertifikasi</label>
            <textarea
              className="form-control"
              placeholder="Catatan dari auditor..."
              value={issueForm.notes}
              onChange={(e) => setIssueForm({ ...issueForm, notes: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Masa Berlaku (Hari) *</label>
            <input
              className="form-control"
              type="number"
              min="1"
              value={issueForm.validDays}
              onChange={(e) => setIssueForm({ ...issueForm, validDays: e.target.value })}
              required
            />
          </div>
          <FileUpload
            label="Upload Dokumen Sertifikat (opsional)"
            onUploaded={(cid) => setIssueForm({ ...issueForm, ipfsCID: cid })}
          />
          {issueForm.ipfsCID && (
            <p style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--green-primary)" }}>
              ✅ IPFS CID: {issueForm.ipfsCID.slice(0, 30)}...
            </p>
          )}
          <div className="modal-footer" style={{ padding: "1rem 0 0", border: "none" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowIssueModal(false)}>Batal</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !issueForm.productId}>
              {submitting ? <><span className="loading-spinner"></span> Menerbitkan...</> : "Terbitkan Sertifikat"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Revoke Modal */}
      <Modal isOpen={showRevokeModal} onClose={() => setShowRevokeModal(false)} title="Revoke Sertifikat">
        <p style={{ color: "var(--text-secondary)", marginBottom: "1rem" }}>
          Anda akan mencabut sertifikat <strong>#{selectedCert?.id}</strong>. Tindakan ini akan dicatat secara permanen di blockchain.
        </p>
        <div className="form-group">
          <label>Alasan Revoke *</label>
          <textarea
            className="form-control"
            placeholder="Jelaskan alasan pencabutan..."
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            required
          />
        </div>
        <div className="modal-footer" style={{ padding: "1rem 0 0", border: "none" }}>
          <button className="btn btn-secondary" onClick={() => setShowRevokeModal(false)}>Batal</button>
          <button className="btn btn-danger" onClick={handleRevoke} disabled={submitting || !revokeReason}>
            {submitting ? <><span className="loading-spinner"></span> Processing...</> : "🚫 Revoke Sertifikat"}
          </button>
        </div>
      </Modal>
    </>
  );
}
