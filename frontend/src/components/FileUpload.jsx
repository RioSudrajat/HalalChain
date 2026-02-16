"use client";

import { useState, useRef } from "react";
import { uploadFileToIPFS, uploadJSONToIPFS } from "@/lib/ipfs";

export default function FileUpload({ onUploaded, label = "Upload Document", acceptJson = false }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef(null);

  const handleFile = async (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setUploading(true);

    try {
      let result;
      if (acceptJson) {
        const text = await selectedFile.text();
        const json = JSON.parse(text);
        result = await uploadJSONToIPFS(json, selectedFile.name);
      } else {
        result = await uploadFileToIPFS(selectedFile, selectedFile.name);
      }

      if (result.success) {
        onUploaded(result.ipfsHash);
      } else {
        console.error("Upload failed:", result.error);
      }
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.5rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      <div
        className={`file-upload ${dragging ? "dragging" : ""}`}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
      >
        <input
          ref={fileRef}
          type="file"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files[0])}
          accept={acceptJson ? ".json" : "*"}
        />
        {uploading ? (
          <>
            <div className="upload-icon"><span className="loading-spinner"></span></div>
            <p>Uploading to IPFS...</p>
          </>
        ) : (
          <>
            <div className="upload-icon">📁</div>
            <p>Drag & drop or click to upload</p>
            {file && <div className="file-name">✅ {file.name}</div>}
          </>
        )}
      </div>
    </div>
  );
}
