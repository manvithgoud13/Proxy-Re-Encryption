const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
  console.log("Deploying SecureFileStorage contract...");

  const SecureFileStorage = await hre.ethers.getContractFactory("SecureFileStorage");
  const contract = await SecureFileStorage.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("SecureFileStorage deployed to:", contractAddress);

  const contractData = {
    address: contractAddress,
    abi: JSON.parse(contract.interface.formatJson())
  };

  const artifactsPath = path.join(__dirname, '../artifacts/contracts/SecureFileStorage.sol/SecureFileStorage.json');
  const artifact = JSON.parse(fs.readFileSync(artifactsPath, 'utf8'));

  const frontendContractPath = path.join(__dirname, '../frontend/src/contracts/SecureFileStorage.json');
  fs.writeFileSync(
    frontendContractPath,
    JSON.stringify({ abi: artifact.abi, address: contractAddress }, null, 2)
  );

  console.log("Contract ABI saved to frontend");
  console.log("\n=== DEPLOYMENT COMPLETE ===");
  console.log("Contract Address:", contractAddress);
  console.log("\nNext steps:");
  console.log("1. Update .env file with contract address");
  console.log("2. Update frontend/.env file with contract address");
  console.log("3. Start the backend proxy service: npm run proxy");
  console.log("4. Start the frontend: npm run frontend");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
