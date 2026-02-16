const hre = require("hardhat");

async function main() {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const HalalChain = await hre.ethers.getContractAt("HalalCertification", contractAddress);

  console.log("Checking System Stats...");
  const stats = await HalalChain.getSystemStats();
  
  console.log("Total Users (Blockchain):", stats.totalUsers.toString());
  console.log("Total Products:", stats.totalProducts.toString());
  
  if (stats.totalUsers.toString() === "3") {
    console.log("✅ Backend Data is CORRECT. Issue is likely in Frontend/MetaMask caching.");
  } else {
    console.log("❌ Backend Data is INCORRECT. Script execution might have failed or reverted.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
