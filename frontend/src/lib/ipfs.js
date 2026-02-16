const PINATA_JWT = process.env.NEXT_PUBLIC_PINATA_JWT;
const IPFS_GATEWAY = process.env.NEXT_PUBLIC_IPFS_GATEWAY || "https://gateway.pinata.cloud/ipfs";

/**
 * Upload JSON metadata to IPFS via Pinata
 */
export async function uploadJSONToIPFS(jsonData, name = "HalalChain Data") {
  try {
    const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${PINATA_JWT}`,
      },
      body: JSON.stringify({
        pinataContent: jsonData,
        pinataMetadata: { name, keyvalues: { app: "HalalChain" } },
        pinataOptions: { cidVersion: 1 },
      }),
    });

    if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
    const result = await response.json();
    return { success: true, ipfsHash: result.IpfsHash };
  } catch (error) {
    console.error("IPFS upload error:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Upload a file to IPFS via Pinata
 */
export async function uploadFileToIPFS(file, name) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("pinataMetadata", JSON.stringify({ name: name || file.name, keyvalues: { app: "HalalChain" } }));
    formData.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));

    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: { Authorization: `Bearer ${PINATA_JWT}` },
      body: formData,
    });

    if (!response.ok) throw new Error(`Upload failed: ${response.statusText}`);
    const result = await response.json();
    return { success: true, ipfsHash: result.IpfsHash };
  } catch (error) {
    console.error("IPFS file upload error:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Get the full IPFS gateway URL
 */
export function getIPFSUrl(cid) {
  if (!cid) return "";
  return `${IPFS_GATEWAY}/${cid}`;
}

/**
 * Fetch JSON data from IPFS
 */
export async function fetchFromIPFS(cid) {
  try {
    const response = await fetch(getIPFSUrl(cid));
    if (!response.ok) throw new Error("Fetch failed");
    return { success: true, data: await response.json() };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
