# HalalChain — Decentralized Halal Certification Tracking System

Sistem pelacakan sertifikasi halal terdesentralisasi menggunakan Blockchain (Polygon/EVM), Smart Contracts (Solidity), IPFS (Pinata), dan Frontend (Next.js + Ethers.js + MetaMask). Tujuannya: menjamin **integritas data**, **transparansi**, dan **anti-manipulasi** dalam proses sertifikasi halal.

## User Review Required

> [!IMPORTANT]
> **API Keys Needed**: Anda perlu menyiapkan beberapa API key sebelum deployment:
> 1. **Pinata API Key** — untuk IPFS storage (gratis di [pinata.cloud](https://pinata.cloud))
> 2. **Alchemy/Infura RPC URL** — untuk koneksi ke Polygon network
> 3. **Private Key** — wallet deployer untuk deploy smart contract
> 4. **PolygonScan API Key** — untuk contract verification (opsional)

> [!WARNING]
> Smart contract yang sudah di-deploy ke blockchain **tidak bisa diubah**. Pastikan review kontrak dengan teliti sebelum deploy ke mainnet.

---

## Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (Next.js)"]
        UI[Next.js App Router]
        W3[Web3 Context / Ethers.js]
        IPFS_FE[IPFS Upload Module]
    end
    
    subgraph Blockchain["Polygon Network"]
        SC[HalalCertification.sol]
        EV[Event Logs]
    end
    
    subgraph Storage["IPFS (Pinata)"]
        DOC[Certificate Documents]
        META[Product Metadata JSON]
    end
    
    UI --> W3
    W3 -->|MetaMask| SC
    SC --> EV
    UI --> IPFS_FE
    IPFS_FE -->|Pinata API| DOC
    IPFS_FE -->|Pinata API| META
    SC -->|stores CID| META
```

---

## Proposed Changes

### Smart Contract Layer (Backend)

#### [NEW] [hardhat.config.js](file:///d:/HalalChain/backend/hardhat.config.js)
- Hardhat configuration with Solidity 0.8.20, optimizer enabled
- Network config: `hardhat` (local), `polygonAmoy` (testnet), `polygon` (mainnet)
- Environment variables via `dotenv`

#### [NEW] [HalalCertification.sol](file:///d:/HalalChain/backend/contracts/HalalCertification.sol)
Smart contract utama dengan fitur:

| Feature | Description |
|---------|-------------|
| **Role Management** | `ADMIN`, `AUDITOR`, `PRODUCER` roles menggunakan mapping |
| **Product Registration** | Producer mendaftarkan produk dengan metadata IPFS CID |
| **Certification** | Auditor menerbitkan sertifikasi halal dengan expiry date |
| **Supply Chain** | Checkpoint tracking dari produksi → distribusi → retail |
| **Verification** | Public function untuk verifikasi keaslian sertifikat |
| **Revocation** | Admin/Auditor bisa revoke sertifikat jika ditemukan pelanggaran |
| **Events** | Emit event untuk setiap aksi (transparansi & audit trail) |

Key structs & functions:
```solidity
struct Product { 
    string name; string ipfsCID; address producer; 
    uint256 registeredAt; bool isActive; 
}
struct Certificate { 
    uint256 productId; address auditor; string ipfsCID;
    uint256 issuedAt; uint256 expiresAt; 
    CertStatus status; 
}
struct SupplyChainCheckpoint { 
    uint256 productId; location; action;
    address actor; uint256 timestamp; string ipfsCID; 
}
```

#### [NEW] [deploy.js](file:///d:/HalalChain/backend/scripts/deploy.js)
Deployment script menggunakan Hardhat standard deployment

#### [NEW] [HalalCertification.test.js](file:///d:/HalalChain/backend/test/HalalCertification.test.js)
Comprehensive unit tests covering:
- Role assignment & access control
- Product registration
- Certificate issuance & revocation
- Supply chain checkpoint tracking
- Public verification queries

---

### IPFS Integration (Backend Utility)

#### [NEW] [pinata.js](file:///d:/HalalChain/backend/utils/pinata.js)
- Helper functions untuk upload file ke Pinata IPFS
- Pin JSON metadata (product info, certificate data)
- Retrieve/unpin content

---

### Frontend (Next.js App)

#### [NEW] Next.js Project in `frontend/`
Initialized via `npx create-next-app@latest` with App Router

#### [NEW] [Web3Provider.jsx](file:///d:/HalalChain/frontend/src/context/Web3Context.jsx)
- React Context untuk MetaMask connection
- Auto-detect Polygon network & prompt switch
- Expose: `account`, `provider`, `signer`, `contract`, `connect()`, `disconnect()`

#### [NEW] [contractConfig.js](file:///d:/HalalChain/frontend/src/lib/contractConfig.js)
- Contract ABI (copy from backend artifacts)
- Contract address per network
- Ethers.js contract instance factory

#### [NEW] [ipfs.js](file:///d:/HalalChain/frontend/src/lib/ipfs.js)
- Client-side IPFS upload via Pinata API
- Fetch content from IPFS gateway

#### Pages (App Router):

| Page | Route | Description |
|------|-------|-------------|
| **Dashboard** | `/` | Overview stats, recent certificates, supply chain activity |
| **Products** | `/products` | Register & manage halal products |
| **Certificates** | `/certificates` | Issue, view, verify certificates |
| **Supply Chain** | `/supply-chain` | Track product journey with timeline UI |
| **Verify** | `/verify` | Publik verification page (no wallet needed) |

#### UI Components:

| Component | Description |
|-----------|-------------|
| `Navbar` | Navigation with wallet connect button |
| `WalletButton` | MetaMask connect/disconnect dengan address display |
| `ProductCard` | Card display untuk product info |
| `CertificateCard` | Certificate status card dengan badge |
| `SupplyChainTimeline` | Visual timeline untuk tracking steps |
| `FileUpload` | IPFS file upload dengan progress |
| `StatsCard` | Dashboard statistics card |
| `Modal` | Reusable modal untuk forms |
| `Toast` | Notification system |

#### Design System:
- **Theme**: Dark mode dengan Islamic green accent (`#00C853`)
- **Style**: Glassmorphism cards, gradient backgrounds, micro-animations
- **Font**: Inter (Google Fonts)
- **Responsive**: Mobile-first design

---

## File Structure

```
d:/HalalChain/
├── backend/
│   ├── contracts/
│   │   └── HalalCertification.sol
│   ├── scripts/
│   │   └── deploy.js
│   ├── test/
│   │   └── HalalCertification.test.js
│   ├── utils/
│   │   └── pinata.js
│   ├── hardhat.config.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.jsx
│   │   │   ├── page.jsx              (Dashboard)
│   │   │   ├── globals.css
│   │   │   ├── products/page.jsx
│   │   │   ├── certificates/page.jsx
│   │   │   ├── supply-chain/page.jsx
│   │   │   └── verify/page.jsx
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── WalletButton.jsx
│   │   │   ├── ProductCard.jsx
│   │   │   ├── CertificateCard.jsx
│   │   │   ├── SupplyChainTimeline.jsx
│   │   │   ├── FileUpload.jsx
│   │   │   ├── StatsCard.jsx
│   │   │   ├── Modal.jsx
│   │   │   └── Toast.jsx
│   │   ├── context/
│   │   │   └── Web3Context.jsx
│   │   └── lib/
│   │       ├── contractConfig.js
│   │       └── ipfs.js
│   ├── public/
│   ├── package.json
│   └── .env.local.example
```

---

## Step-by-Step Guide (Apa yang Harus Dilakukan)

### Phase 1: Backend Setup
1. Initialize Hardhat project & install dependencies
2. Write smart contract `HalalCertification.sol`
3. Write & run unit tests
4. Deploy ke local Hardhat node (untuk development)

### Phase 2: Frontend Setup
5. Initialize Next.js project
6. Setup Web3 context & MetaMask integration
7. Build all pages & components
8. Connect frontend ke smart contract

### Phase 3: IPFS Integration
9. Setup Pinata account & get API keys
10. Implement file upload & retrieval

### Phase 4: Testing & Deployment
11. Full testing (contracts + frontend)
12. Deploy contract ke Polygon Amoy testnet
13. Update frontend config with deployed address
14. Test end-to-end on testnet

---

## Verification Plan

### Automated Tests
1. **Smart contract tests** — Run via Hardhat:
   ```bash
   cd d:/HalalChain/backend
   npx hardhat test
   ```
   - Tests cover: role management, product registration, certification lifecycle, supply chain tracking, access control, revocation

2. **Frontend build check**:
   ```bash
   cd d:/HalalChain/frontend
   npm run build
   ```

### Manual Verification
1. **Start local blockchain**: `npx hardhat node` (in backend/)
2. **Deploy contract locally**: `npx hardhat run scripts/deploy.js --network localhost`
3. **Start frontend**: `npm run dev` (in frontend/)
4. **Browser testing**: Connect MetaMask to localhost:8545, test all flows
