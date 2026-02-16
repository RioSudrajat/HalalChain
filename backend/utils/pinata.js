/**
 * Pinata IPFS Utility Module
 * 
 * Helper functions for uploading and managing files on IPFS via Pinata API.
 * Used for storing certificate documents, product metadata, and checkpoint evidence.
 */

require("dotenv").config();

const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY;
const PINATA_JWT = process.env.PINATA_JWT;
const PINATA_BASE_URL = "https://api.pinata.cloud";
const IPFS_GATEWAY = "https://gateway.pinata.cloud/ipfs";

/**
 * Pin JSON data to IPFS via Pinata
 * @param {Object} jsonData - JSON data to pin
 * @param {string} name - Name for the pin
 * @returns {Object} - { success, ipfsHash, pinSize, timestamp }
 */
async function pinJSONToIPFS(jsonData, name = "HalalChain Data") {
  try {
    const response = await fetch(`${PINATA_BASE_URL}/pinning/pinJSONToIPFS`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: JSON.stringify({
        pinataContent: jsonData,
        pinataMetadata: {
          name: name,
          keyvalues: {
            app: "HalalChain",
            type: "metadata",
          },
        },
        pinataOptions: {
          cidVersion: 1,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Pinata API error: ${response.statusText}`);
    }

    const result = await response.json();
    return {
      success: true,
      ipfsHash: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp,
    };
  } catch (error) {
    console.error("Error pinning JSON to IPFS:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Pin a file to IPFS via Pinata
 * @param {ReadableStream|Buffer} fileData - File data to upload
 * @param {string} fileName - Name of the file
 * @returns {Object} - { success, ipfsHash, pinSize, timestamp }
 */
async function pinFileToIPFS(fileData, fileName) {
  try {
    const formData = new FormData();
    formData.append("file", fileData, fileName);
    formData.append(
      "pinataMetadata",
      JSON.stringify({
        name: fileName,
        keyvalues: {
          app: "HalalChain",
          type: "document",
        },
      })
    );
    formData.append(
      "pinataOptions",
      JSON.stringify({
        cidVersion: 1,
      })
    );

    const response = await fetch(`${PINATA_BASE_URL}/pinning/pinFileToIPFS`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Pinata API error: ${response.statusText}`);
    }

    const result = await response.json();
    return {
      success: true,
      ipfsHash: result.IpfsHash,
      pinSize: result.PinSize,
      timestamp: result.Timestamp,
    };
  } catch (error) {
    console.error("Error pinning file to IPFS:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get IPFS gateway URL for a CID
 * @param {string} cid - IPFS CID
 * @returns {string} - Full gateway URL
 */
function getIPFSUrl(cid) {
  return `${IPFS_GATEWAY}/${cid}`;
}

/**
 * Fetch content from IPFS via gateway
 * @param {string} cid - IPFS CID
 * @returns {Object} - Fetched content
 */
async function fetchFromIPFS(cid) {
  try {
    const response = await fetch(getIPFSUrl(cid));
    if (!response.ok) {
      throw new Error(`Failed to fetch from IPFS: ${response.statusText}`);
    }
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching from IPFS:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Unpin content from Pinata IPFS
 * @param {string} cid - IPFS CID to unpin
 * @returns {Object} - { success }
 */
async function unpinFromIPFS(cid) {
  try {
    const response = await fetch(`${PINATA_BASE_URL}/pinning/unpin/${cid}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Pinata API error: ${response.statusText}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Error unpinning from IPFS:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Test Pinata connection
 * @returns {Object} - { success, message }
 */
async function testPinataConnection() {
  try {
    const response = await fetch(`${PINATA_BASE_URL}/data/testAuthentication`, {
      headers: {
        Authorization: `Bearer ${PINATA_JWT}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.statusText}`);
    }

    const result = await response.json();
    return { success: true, message: result.message };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  pinJSONToIPFS,
  pinFileToIPFS,
  getIPFSUrl,
  fetchFromIPFS,
  unpinFromIPFS,
  testPinataConnection,
  IPFS_GATEWAY,
};
