import { ethers } from "ethers";

// Contract ABI - Human-readable format for ethers.js
export const CONTRACT_ABI = [
  // Constructor
  "constructor()",
  
  // Events
  "event UserRegistered(address indexed userAddress, uint8 role, string name, string organization)",
  "event UserDeactivated(address indexed userAddress)",
  "event UserActivated(address indexed userAddress)",
  "event RoleChanged(address indexed userAddress, uint8 oldRole, uint8 newRole)",
  "event ProductRegistered(uint256 indexed productId, string name, address indexed producer, string ipfsCID)",
  "event ProductUpdated(uint256 indexed productId, string name, string ipfsCID)",
  "event ProductDeactivated(uint256 indexed productId)",
  "event CertificateIssued(uint256 indexed certId, uint256 indexed productId, address indexed auditor, uint8 status)",
  "event CertificateApproved(uint256 indexed certId, uint256 indexed productId, address indexed auditor)",
  "event CertificateRevoked(uint256 indexed certId, uint256 indexed productId, address indexed revokedBy, string reason)",
  "event CheckpointAdded(uint256 indexed checkpointId, uint256 indexed productId, string location, string action, address indexed actor)",

  // User Management
  "function registerUser(address _userAddress, uint8 _role, string _name, string _organization)",
  "function changeUserRole(address _userAddress, uint8 _newRole)",
  "function deactivateUser(address _userAddress)",
  "function activateUser(address _userAddress)",

  // Product Management
  "function registerProduct(string _name, string _description, string _ipfsCID) returns (uint256)",
  "function updateProduct(uint256 _productId, string _name, string _description, string _ipfsCID)",
  "function deactivateProduct(uint256 _productId)",

  // Certification
  "function issueCertificate(uint256 _productId, string _ipfsCID, string _notes, uint256 _validDays) returns (uint256)",
  "function revokeCertificate(uint256 _certId, string _reason)",

  // Supply Chain
  "function addCheckpoint(uint256 _productId, string _location, string _action, string _ipfsCID, string _notes) returns (uint256)",

  // View Functions
  "function owner() view returns (address)",
  "function productCount() view returns (uint256)",
  "function certificateCount() view returns (uint256)",
  "function checkpointCount() view returns (uint256)",
  "function userCount() view returns (uint256)",

  "function verifyProduct(uint256 _productId) view returns (bool isValid, uint256 certId, address auditor, uint256 expiresAt)",
  "function getProductCertificates(uint256 _productId) view returns (uint256[])",
  "function getProductCheckpoints(uint256 _productId) view returns (uint256[])",
  "function getProducerProducts(address _producer) view returns (uint256[])",
  "function getAuditorCertificates(address _auditor) view returns (uint256[])",
  "function getUserProfile(address _userAddress) view returns (tuple(address userAddress, uint8 role, string name, string organization, uint256 registeredAt, bool isActive))",
  "function getProduct(uint256 _productId) view returns (tuple(uint256 id, string name, string description, string ipfsCID, address producer, uint256 registeredAt, bool isActive))",
  "function getCertificate(uint256 _certId) view returns (tuple(uint256 id, uint256 productId, address auditor, string ipfsCID, string notes, uint256 issuedAt, uint256 expiresAt, uint8 status))",
  "function getCheckpoint(uint256 _checkpointId) view returns (tuple(uint256 id, uint256 productId, string location, string action, address actor, uint256 timestamp, string ipfsCID, string notes))",
  "function getCertificateStatus(uint256 _certId) view returns (uint8)",
  "function getSystemStats() view returns (uint256 totalProducts, uint256 totalCertificates, uint256 totalCheckpoints, uint256 totalUsers)",
];

// Contract Address
export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "";

// Role Enum Mapping
export const ROLES = {
  0: "None",
  1: "Producer",
  2: "Auditor",
  3: "Admin",
};

export const ROLE_VALUES = {
  NONE: 0,
  PRODUCER: 1,
  AUDITOR: 2,
  ADMIN: 3,
};

// Certificate Status Mapping
export const CERT_STATUS = {
  0: "Pending",
  1: "Approved",
  2: "Revoked",
  3: "Expired",
};

export const CERT_STATUS_COLORS = {
  0: "#f59e0b", // amber
  1: "#10b981", // green
  2: "#ef4444", // red
  3: "#6b7280", // gray
};

// Chain Configuration
export const SUPPORTED_CHAINS = {
  31337: {
    name: "Hardhat Local",
    rpcUrl: "http://127.0.0.1:8545",
    explorer: "",
  },
  80002: {
    name: "Polygon Amoy Testnet",
    rpcUrl: "https://rpc-amoy.polygon.technology",
    explorer: "https://amoy.polygonscan.com",
  },
  137: {
    name: "Polygon Mainnet",
    rpcUrl: "https://polygon-rpc.com",
    explorer: "https://polygonscan.com",
  },
};

/**
 * Create a contract instance
 * @param {ethers.Provider | ethers.Signer} providerOrSigner
 * @returns {ethers.Contract}
 */
export function getContract(providerOrSigner) {
  return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, providerOrSigner);
}

/**
 * Format address for display
 */
export function formatAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format timestamp to readable date
 */
export function formatTimestamp(timestamp) {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
