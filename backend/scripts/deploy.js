const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying HalalCertification contract...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📍 Deployer address:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Deployer balance:", hre.ethers.formatEther(balance), "MATIC\n");

  // Deploy HalalCertification
  const HalalCertification = await hre.ethers.getContractFactory("HalalCertification");
  const halalCert = await HalalCertification.deploy();
  await halalCert.waitForDeployment();

  const contractAddress = await halalCert.getAddress();
  console.log("✅ HalalCertification deployed to:", contractAddress);
  console.log("🔗 Network:", hre.network.name);
  console.log("⛓️  Chain ID:", (await hre.ethers.provider.getNetwork()).chainId.toString());

  // Verify on explorer if not on localhost/hardhat
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n⏳ Waiting for block confirmations...");
    // Wait for 5 block confirmations
    const deployTx = halalCert.deploymentTransaction();
    if (deployTx) {
      await deployTx.wait(5);
    }

    console.log("🔍 Verifying contract on explorer...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("✅ Contract verified!");
    } catch (error) {
      if (error.message.includes("Already Verified")) {
        console.log("ℹ️  Contract already verified");
      } else {
        console.error("❌ Verification failed:", error.message);
      }
    }
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(50));
  console.log(`Contract: HalalCertification`);
  console.log(`Address:  ${contractAddress}`);
  console.log(`Network:  ${hre.network.name}`);
  console.log(`Owner:    ${deployer.address}`);
  console.log("=".repeat(50));
  console.log("\n💡 Next steps:");
  console.log("1. Copy the contract address to your frontend .env.local");
  console.log("2. Copy the ABI from artifacts/contracts/HalalCertification.sol/HalalCertification.json");
  console.log("3. Update NEXT_PUBLIC_CONTRACT_ADDRESS in frontend/.env.local");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
