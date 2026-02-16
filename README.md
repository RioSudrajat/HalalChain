# HalalChain 🌿⛓️
**Sistem Sertifikasi & Pelacakan Halal Terdesentralisasi**

HalalChain adalah platform berbasis blockchain yang menjamin integritas, transparansi, dan keamanan data sertifikasi halal mulai dari produsen hingga konsumen akhir. Dibangun di atas jaringan Polygon (Hardhat Local Dev environment) untuk efisiensi biaya dan kecepatan.

---

## 🚀 Fitur Utama

- **Role Management**: Admin, Producer (Produsen), Auditor (LPPOM MUI), Consumer.
- **Sertifikasi Transparan**: Sertifikat halal diterbitkan on-chain dan tidak bisa dipalsukan.
- **Supply Chain Tracking**: Pelacakan riwayat produk dari pabrik hingga toko.
- **Verifikasi Real-time**: Konsumen dapat memindai QR Code atau input ID produk untuk melihat status validitas.
- **Dashboard Interaktif**: Antarmuka modern (Next.js) dengan visualisasi data on-chain.

---

## 🛠️ Teknologi yang Digunakan

### Backend (Blockchain)
- **Solidity**: Smart contract development.
- **Hardhat**: Development environment, testing, & deployment.
- **Ethers.js**: Library interaksi blockchain.
- **IPFS (Pinata)**: Penyimpanan terdesentralisasi untuk dokumen sertifikat & foto produk.

### Frontend (User Interface)
- **Next.js 14**: React Framework (App Router).
- **Tailwind CSS**: Styling modern & responsif.
- **Framer Motion**: Animasi UI yang smooth.
- **Ethers.js V6**: Koneksi Wallet & Smart Contract.

---

## ⚙️ Persiapan Lokal (Local Setup)

### Prasyarat
- **Node.js**: (v18+ recommended)
- **Git**
- **MetaMask Extension**: Di browser Chrome/Edge/Firefox.

### 1. Clone Repository & Install Dependencies

```bash
# Clone project
git clone https://github.com/username/HalalChain.git
cd HalalChain

# Install Backend Deps
cd backend
npm install

# Install Frontend Deps
cd ../frontend
npm install
```

### 2. Jalankan Blockchain Lokal (Backend)

Buka terminal baru di folder `backend`:
```bash
cd backend
npx hardhat node
```
*Terminal ini jangan ditutup! Ini adalah server blockchain lokal.*

### 3. Deploy Smart Contract

Buka terminal kedua di folder `backend`:
```bash
cd backend

# Deploy Contract & Setup Roles
npx hardhat run scripts/deploy.js --network localhost
npx hardhat run scripts/setup_roles.js --network localhost
```

👉 **PENTING**:
1.  Copy **Address Contract** yang muncul di terminal deploy.
2.  Update file `frontend/.env.local` di bagian `NEXT_PUBLIC_CONTRACT_ADDRESS`.

### 4. Jalankan Frontend

Buka terminal ketiga di folder `frontend`:
```bash
cd frontend
npm run dev
```
Buka browser di **http://localhost:3000** (atau port yang disarankan).

---

## 🦊 Troubleshooting (Wajib Baca!)

Jika muncul error **"BAD_DATA"**, **"Nonce too high"**, atau **Total User 0** padahal sudah setup:

1.  **Reset MetaMask (WAJIB setiap restart Hardhat Node)**
    -   Buka MetaMask -> **Settings** -> **Advanced**.
    -   Klik **Clear Activity Tab Data**.
    -   *Ini menghapus cache transaksi lama yang bikin error.*

2.  **Import Akun Test**
    -   Ambil Private Key dari terminal `npx hardhat node`.
    -   Account #0: **Admin**
    -   Account #3: **Producer** (PT Halal Sejahtera)
    -   Account #4: **Auditor** (LPPOM MUI)

3.  **Pastikan Network Benar**
    -   RPC URL: `http://127.0.0.1:8545`
    -   Chain ID: `31337`

---

## 📜 Lisensi
MIT License - Free to use for educational purposes.
