const hre = require("hardhat");

async function main() {
  const accounts = await hre.ethers.getSigners();
  const admin = accounts[0];      // Tetap Admin (Deployer)
  const producer = accounts[3];   // Ganti ke Account #3
  const auditor = accounts[4];    // Ganti ke Account #4
  
  // PASTIIN SAMA DENGAN .env.local
  // Jika beda, update variable ini
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; 
  
  console.log("Connecting to contract at:", contractAddress);
  const HalalChain = await hre.ethers.getContractAt("HalalCertification", contractAddress);

  console.log("\n--- Setting up NEW Roles (Fresh Accounts) ---");

  // 1. Register Producer (Account #3)
  console.log(`Registering Producer (Account #3): ${producer.address}...`);
  try {
    const tx1 = await HalalChain.connect(admin).registerUser(
      producer.address, 
      1, // Role: Producer
      "PT Halal Sejahtera (Baru)", 
      "New Food Manufacturer"
    );
    await tx1.wait();
    console.log("✅ Producer Registered!");
  } catch (e) {
    console.log("⚠️ Producer registration failed:", e.message);
  }

  // 2. Register Auditor (Account #4)
  console.log(`Registering Auditor (Account #4): ${auditor.address}...`);
  try {
    const tx2 = await HalalChain.connect(admin).registerUser(
      auditor.address, 
      2, // Role: Auditor
      "LPPOM MUI (Baru)", 
      "New Halal Certification Body"
    );
    await tx2.wait();
    console.log("✅ Auditor Registered!");
  } catch (e) {
    console.log("⚠️ Auditor registration failed:", e.message);
  }

  console.log("\n--- Ready for Testing ---");
  console.log("Account #0 (Admin):", admin.address);
  console.log("Account #3 (Producer):", producer.address);
  console.log("Account #4 (Auditor):", auditor.address);
  console.log("\n⚠️ PENTING: Import PRIVATE KEY dari Account #3 dan #4 di terminal 'npx hardhat node' ke MetaMask!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
