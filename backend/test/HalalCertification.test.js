const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HalalCertification", function () {
  let halalCert;
  let owner, admin, auditor, producer, producer2, user;

  beforeEach(async function () {
    [owner, admin, auditor, producer, producer2, user] = await ethers.getSigners();

    const HalalCertification = await ethers.getContractFactory("HalalCertification");
    halalCert = await HalalCertification.deploy();
    await halalCert.waitForDeployment();

    // Register users with roles
    await halalCert.registerUser(admin.address, 3, "Admin User", "HalalChain Admin");     // ADMIN = 3
    await halalCert.registerUser(auditor.address, 2, "Auditor User", "MUI");              // AUDITOR = 2
    await halalCert.registerUser(producer.address, 1, "Producer User", "PT Halal Food");  // PRODUCER = 1
    await halalCert.registerUser(producer2.address, 1, "Producer 2", "PT Food Co");       // PRODUCER = 1
  });

  // ============================================================
  //                    DEPLOYMENT TESTS
  // ============================================================

  describe("Deployment", function () {
    it("Should set the correct owner", async function () {
      expect(await halalCert.owner()).to.equal(owner.address);
    });

    it("Should register owner as admin", async function () {
      const profile = await halalCert.getUserProfile(owner.address);
      expect(profile.role).to.equal(3); // ADMIN
      expect(profile.isActive).to.be.true;
      expect(profile.name).to.equal("System Admin");
    });

    it("Should initialize counters to zero (except userCount)", async function () {
      expect(await halalCert.productCount()).to.equal(0);
      expect(await halalCert.certificateCount()).to.equal(0);
      expect(await halalCert.checkpointCount()).to.equal(0);
    });
  });

  // ============================================================
  //                  USER MANAGEMENT TESTS
  // ============================================================

  describe("User Management", function () {
    it("Should register a new user with correct role", async function () {
      const profile = await halalCert.getUserProfile(auditor.address);
      expect(profile.role).to.equal(2); // AUDITOR
      expect(profile.name).to.equal("Auditor User");
      expect(profile.organization).to.equal("MUI");
      expect(profile.isActive).to.be.true;
    });

    it("Should emit UserRegistered event", async function () {
      const newUser = (await ethers.getSigners())[6];
      await expect(halalCert.registerUser(newUser.address, 1, "New Producer", "Company"))
        .to.emit(halalCert, "UserRegistered")
        .withArgs(newUser.address, 1, "New Producer", "Company");
    });

    it("Should reject duplicate user registration", async function () {
      await expect(
        halalCert.registerUser(auditor.address, 2, "Duplicate", "Org")
      ).to.be.revertedWith("User already registered");
    });

    it("Should reject registration with NONE role", async function () {
      const newUser = (await ethers.getSigners())[6];
      await expect(
        halalCert.registerUser(newUser.address, 0, "Test", "Org")
      ).to.be.revertedWith("Invalid role");
    });

    it("Should reject registration from non-admin", async function () {
      const newUser = (await ethers.getSigners())[6];
      await expect(
        halalCert.connect(producer).registerUser(newUser.address, 1, "Test", "Org")
      ).to.be.revertedWith("Only admin can call this");
    });

    it("Should change user role", async function () {
      await halalCert.changeUserRole(producer.address, 2); // Change to AUDITOR
      const profile = await halalCert.getUserProfile(producer.address);
      expect(profile.role).to.equal(2);
    });

    it("Should deactivate and activate user", async function () {
      await halalCert.deactivateUser(producer.address);
      let profile = await halalCert.getUserProfile(producer.address);
      expect(profile.isActive).to.be.false;

      await halalCert.activateUser(producer.address);
      profile = await halalCert.getUserProfile(producer.address);
      expect(profile.isActive).to.be.true;
    });

    it("Should not allow deactivating owner", async function () {
      await expect(
        halalCert.deactivateUser(owner.address)
      ).to.be.revertedWith("Cannot deactivate owner");
    });
  });

  // ============================================================
  //                 PRODUCT MANAGEMENT TESTS
  // ============================================================

  describe("Product Management", function () {
    it("Should register a product", async function () {
      await halalCert.connect(producer).registerProduct(
        "Halal Chicken",
        "Free-range halal chicken",
        "QmTest123IPFSCID"
      );

      const product = await halalCert.getProduct(1);
      expect(product.name).to.equal("Halal Chicken");
      expect(product.description).to.equal("Free-range halal chicken");
      expect(product.ipfsCID).to.equal("QmTest123IPFSCID");
      expect(product.producer).to.equal(producer.address);
      expect(product.isActive).to.be.true;
    });

    it("Should emit ProductRegistered event", async function () {
      await expect(
        halalCert.connect(producer).registerProduct("Halal Beef", "Organic beef", "QmBeef123")
      )
        .to.emit(halalCert, "ProductRegistered")
        .withArgs(1, "Halal Beef", producer.address, "QmBeef123");
    });

    it("Should reject product registration from non-producer", async function () {
      await expect(
        halalCert.connect(auditor).registerProduct("Test", "Test", "QmTest")
      ).to.be.revertedWith("Only producer can call this");
    });

    it("Should update product", async function () {
      await halalCert.connect(producer).registerProduct("Old Name", "Old Desc", "QmOld");
      await halalCert.connect(producer).updateProduct(1, "New Name", "New Desc", "QmNew");

      const product = await halalCert.getProduct(1);
      expect(product.name).to.equal("New Name");
      expect(product.ipfsCID).to.equal("QmNew");
    });

    it("Should not allow non-owner to update product", async function () {
      await halalCert.connect(producer).registerProduct("Test", "Test", "QmTest");
      await expect(
        halalCert.connect(producer2).updateProduct(1, "Hack", "Hack", "QmHack")
      ).to.be.revertedWith("Only product owner can update");
    });

    it("Should deactivate product", async function () {
      await halalCert.connect(producer).registerProduct("Test", "Test", "QmTest");
      await halalCert.connect(producer).deactivateProduct(1);

      const product = await halalCert.getProduct(1);
      expect(product.isActive).to.be.false;
    });

    it("Should track producer products", async function () {
      await halalCert.connect(producer).registerProduct("Product 1", "Desc 1", "Qm1");
      await halalCert.connect(producer).registerProduct("Product 2", "Desc 2", "Qm2");

      const productIds = await halalCert.getProducerProducts(producer.address);
      expect(productIds.length).to.equal(2);
    });
  });

  // ============================================================
  //               CERTIFICATION MANAGEMENT TESTS
  // ============================================================

  describe("Certification Management", function () {
    beforeEach(async function () {
      // Register a product first
      await halalCert.connect(producer).registerProduct(
        "Halal Chicken",
        "Free-range halal chicken",
        "QmProduct123"
      );
    });

    it("Should issue a certificate", async function () {
      await halalCert.connect(auditor).issueCertificate(
        1,
        "QmCert123",
        "Meets all halal requirements",
        365
      );

      const cert = await halalCert.getCertificate(1);
      expect(cert.productId).to.equal(1);
      expect(cert.auditor).to.equal(auditor.address);
      expect(cert.ipfsCID).to.equal("QmCert123");
      expect(cert.status).to.equal(1); // APPROVED
    });

    it("Should emit CertificateIssued and CertificateApproved events", async function () {
      const tx = halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365);
      await expect(tx).to.emit(halalCert, "CertificateIssued");
      await expect(tx).to.emit(halalCert, "CertificateApproved");
    });

    it("Should reject certificate from non-auditor", async function () {
      await expect(
        halalCert.connect(producer).issueCertificate(1, "QmCert", "Notes", 365)
      ).to.be.revertedWith("Only auditor can call this");
    });

    it("Should revoke a certificate", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365);
      await halalCert.connect(auditor).revokeCertificate(1, "Violation found");

      const cert = await halalCert.getCertificate(1);
      expect(cert.status).to.equal(2); // REVOKED
    });

    it("Should allow admin to revoke certificate", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365);
      await halalCert.revokeCertificate(1, "Admin revocation");

      const cert = await halalCert.getCertificate(1);
      expect(cert.status).to.equal(2); // REVOKED
    });

    it("Should verify product with valid certificate", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365);

      const [isValid, certId, certAuditor, expiresAt] = await halalCert.verifyProduct(1);
      expect(isValid).to.be.true;
      expect(certId).to.equal(1);
      expect(certAuditor).to.equal(auditor.address);
    });

    it("Should return invalid for revoked certificate", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365);
      await halalCert.connect(auditor).revokeCertificate(1, "Revoked");

      const [isValid] = await halalCert.verifyProduct(1);
      expect(isValid).to.be.false;
    });

    it("Should track product certificates", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert1", "First", 365);
      await halalCert.connect(auditor).issueCertificate(1, "QmCert2", "Second", 365);

      const certIds = await halalCert.getProductCertificates(1);
      expect(certIds.length).to.equal(2);
    });

    it("Should track auditor certificates", async function () {
      await halalCert.connect(auditor).issueCertificate(1, "QmCert1", "Notes", 365);

      const certIds = await halalCert.getAuditorCertificates(auditor.address);
      expect(certIds.length).to.equal(1);
    });
  });

  // ============================================================
  //                SUPPLY CHAIN TRACKING TESTS
  // ============================================================

  describe("Supply Chain Tracking", function () {
    beforeEach(async function () {
      await halalCert.connect(producer).registerProduct(
        "Halal Chicken",
        "Free-range halal chicken",
        "QmProduct123"
      );
    });

    it("Should add a checkpoint", async function () {
      await halalCert.connect(producer).addCheckpoint(
        1,
        "Jakarta, Indonesia",
        "Produced",
        "QmCheck1",
        "Initial production"
      );

      const checkpoint = await halalCert.getCheckpoint(1);
      expect(checkpoint.productId).to.equal(1);
      expect(checkpoint.location).to.equal("Jakarta, Indonesia");
      expect(checkpoint.action).to.equal("Produced");
      expect(checkpoint.actor).to.equal(producer.address);
    });

    it("Should emit CheckpointAdded event", async function () {
      await expect(
        halalCert.connect(producer).addCheckpoint(1, "Jakarta", "Produced", "QmCheck", "Notes")
      )
        .to.emit(halalCert, "CheckpointAdded")
        .withArgs(1, 1, "Jakarta", "Produced", producer.address);
    });

    it("Should track multiple checkpoints for a product", async function () {
      await halalCert.connect(producer).addCheckpoint(1, "Jakarta", "Produced", "Qm1", "Step 1");
      await halalCert.connect(producer).addCheckpoint(1, "Surabaya", "Packed", "Qm2", "Step 2");
      await halalCert.connect(producer).addCheckpoint(1, "Semarang", "Shipped", "Qm3", "Step 3");

      const checkpointIds = await halalCert.getProductCheckpoints(1);
      expect(checkpointIds.length).to.equal(3);
    });

    it("Should allow auditor to add checkpoint", async function () {
      await halalCert.connect(auditor).addCheckpoint(1, "Lab MUI", "Inspected", "QmInspect", "Passed");

      const checkpoint = await halalCert.getCheckpoint(1);
      expect(checkpoint.actor).to.equal(auditor.address);
    });

    it("Should reject checkpoint from unregistered user", async function () {
      await expect(
        halalCert.connect(user).addCheckpoint(1, "Unknown", "Test", "Qm", "Note")
      ).to.be.revertedWith("User is not active");
    });

    it("Should reject checkpoint for non-existent product", async function () {
      await expect(
        halalCert.connect(producer).addCheckpoint(999, "Jakarta", "Produced", "Qm", "Note")
      ).to.be.revertedWith("Product does not exist");
    });
  });

  // ============================================================
  //                   SYSTEM STATS TESTS
  // ============================================================

  describe("System Statistics", function () {
    it("Should return correct system stats", async function () {
      // Register products
      await halalCert.connect(producer).registerProduct("Product 1", "Desc", "Qm1");
      await halalCert.connect(producer).registerProduct("Product 2", "Desc", "Qm2");

      // Issue certificate
      await halalCert.connect(auditor).issueCertificate(1, "QmCert1", "Notes", 365);

      // Add checkpoints
      await halalCert.connect(producer).addCheckpoint(1, "Jakarta", "Produced", "QmCp1", "Note");
      await halalCert.connect(producer).addCheckpoint(1, "Surabaya", "Shipped", "QmCp2", "Note");

      const [totalProducts, totalCerts, totalCheckpoints, totalUsers] =
        await halalCert.getSystemStats();

      expect(totalProducts).to.equal(2);
      expect(totalCerts).to.equal(1);
      expect(totalCheckpoints).to.equal(2);
      expect(totalUsers).to.equal(5); // owner + admin + auditor + producer + producer2
    });
  });

  // ============================================================
  //                  ACCESS CONTROL TESTS
  // ============================================================

  describe("Access Control", function () {
    it("Should prevent deactivated user from registering product", async function () {
      await halalCert.deactivateUser(producer.address);
      await expect(
        halalCert.connect(producer).registerProduct("Test", "Desc", "Qm")
      ).to.be.revertedWith("User is not active");
    });

    it("Should prevent deactivated auditor from issuing certificate", async function () {
      await halalCert.connect(producer).registerProduct("Test", "Desc", "Qm");
      await halalCert.deactivateUser(auditor.address);
      await expect(
        halalCert.connect(auditor).issueCertificate(1, "QmCert", "Notes", 365)
      ).to.be.revertedWith("User is not active");
    });

    it("Should not allow changing owner role", async function () {
      await expect(
        halalCert.connect(admin).changeUserRole(owner.address, 1)
      ).to.be.revertedWith("Cannot change owner role");
    });
  });
});
