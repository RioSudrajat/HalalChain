// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title HalalCertification
 * @notice Decentralized Halal Certification Tracking System
 * @dev Manages product registration, halal certification, and supply chain tracking
 *      with role-based access control and IPFS integration for document storage.
 */
contract HalalCertification {
    // ============================================================
    //                        ENUMS
    // ============================================================

    enum Role {
        NONE,
        PRODUCER,
        AUDITOR,
        ADMIN
    }

    enum CertStatus {
        PENDING,
        APPROVED,
        REVOKED,
        EXPIRED
    }

    // ============================================================
    //                        STRUCTS
    // ============================================================

    struct Product {
        uint256 id;
        string name;
        string description;
        string ipfsCID;          // IPFS CID for product metadata/documents
        address producer;
        uint256 registeredAt;
        bool isActive;
    }

    struct Certificate {
        uint256 id;
        uint256 productId;
        address auditor;
        string ipfsCID;          // IPFS CID for certificate document
        string notes;
        uint256 issuedAt;
        uint256 expiresAt;
        CertStatus status;
    }

    struct SupplyChainCheckpoint {
        uint256 id;
        uint256 productId;
        string location;
        string action;           // e.g., "Produced", "Packed", "Shipped", "Delivered"
        address actor;
        uint256 timestamp;
        string ipfsCID;          // IPFS CID for checkpoint evidence
        string notes;
    }

    struct UserProfile {
        address userAddress;
        Role role;
        string name;
        string organization;
        uint256 registeredAt;
        bool isActive;
    }

    // ============================================================
    //                    STATE VARIABLES
    // ============================================================

    address public owner;

    // Counters
    uint256 public productCount;
    uint256 public certificateCount;
    uint256 public checkpointCount;
    uint256 public userCount;

    // Mappings
    mapping(address => UserProfile) public users;
    mapping(uint256 => Product) public products;
    mapping(uint256 => Certificate) public certificates;
    mapping(uint256 => SupplyChainCheckpoint) public checkpoints;

    // Product => Certificate IDs
    mapping(uint256 => uint256[]) public productCertificates;
    // Product => Checkpoint IDs
    mapping(uint256 => uint256[]) public productCheckpoints;
    // Producer => Product IDs
    mapping(address => uint256[]) public producerProducts;
    // Auditor => Certificate IDs
    mapping(address => uint256[]) public auditorCertificates;

    // ============================================================
    //                        EVENTS
    // ============================================================

    event UserRegistered(address indexed userAddress, Role role, string name, string organization);
    event UserDeactivated(address indexed userAddress);
    event UserActivated(address indexed userAddress);
    event RoleChanged(address indexed userAddress, Role oldRole, Role newRole);

    event ProductRegistered(uint256 indexed productId, string name, address indexed producer, string ipfsCID);
    event ProductUpdated(uint256 indexed productId, string name, string ipfsCID);
    event ProductDeactivated(uint256 indexed productId);

    event CertificateIssued(uint256 indexed certId, uint256 indexed productId, address indexed auditor, CertStatus status);
    event CertificateApproved(uint256 indexed certId, uint256 indexed productId, address indexed auditor);
    event CertificateRevoked(uint256 indexed certId, uint256 indexed productId, address indexed revokedBy, string reason);

    event CheckpointAdded(uint256 indexed checkpointId, uint256 indexed productId, string location, string action, address indexed actor);

    // ============================================================
    //                       MODIFIERS
    // ============================================================

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    modifier onlyAdmin() {
        require(
            users[msg.sender].role == Role.ADMIN || msg.sender == owner,
            "Only admin can call this"
        );
        _;
    }

    modifier onlyAuditor() {
        require(
            users[msg.sender].role == Role.AUDITOR,
            "Only auditor can call this"
        );
        _;
    }

    modifier onlyProducer() {
        require(
            users[msg.sender].role == Role.PRODUCER,
            "Only producer can call this"
        );
        _;
    }

    modifier onlyActiveUser() {
        require(users[msg.sender].isActive, "User is not active");
        _;
    }

    modifier productExists(uint256 _productId) {
        require(_productId > 0 && _productId <= productCount, "Product does not exist");
        _;
    }

    modifier certificateExists(uint256 _certId) {
        require(_certId > 0 && _certId <= certificateCount, "Certificate does not exist");
        _;
    }

    // ============================================================
    //                      CONSTRUCTOR
    // ============================================================

    constructor() {
        owner = msg.sender;

        // Register owner as admin
        userCount++;
        users[msg.sender] = UserProfile({
            userAddress: msg.sender,
            role: Role.ADMIN,
            name: "System Admin",
            organization: "HalalChain",
            registeredAt: block.timestamp,
            isActive: true
        });

        emit UserRegistered(msg.sender, Role.ADMIN, "System Admin", "HalalChain");
    }

    // ============================================================
    //                   USER MANAGEMENT
    // ============================================================

    /**
     * @notice Register a new user with a specific role
     * @param _userAddress Address of the user to register
     * @param _role Role to assign (PRODUCER, AUDITOR, ADMIN)
     * @param _name Name of the user
     * @param _organization Organization the user belongs to
     */
    function registerUser(
        address _userAddress,
        Role _role,
        string memory _name,
        string memory _organization
    ) external onlyAdmin {
        require(_userAddress != address(0), "Invalid address");
        require(users[_userAddress].role == Role.NONE, "User already registered");
        require(_role != Role.NONE, "Invalid role");
        require(bytes(_name).length > 0, "Name is required");

        userCount++;
        users[_userAddress] = UserProfile({
            userAddress: _userAddress,
            role: _role,
            name: _name,
            organization: _organization,
            registeredAt: block.timestamp,
            isActive: true
        });

        emit UserRegistered(_userAddress, _role, _name, _organization);
    }

    /**
     * @notice Change a user's role
     * @param _userAddress Address of the user
     * @param _newRole New role to assign
     */
    function changeUserRole(address _userAddress, Role _newRole) external onlyAdmin {
        require(users[_userAddress].role != Role.NONE, "User not registered");
        require(_newRole != Role.NONE, "Invalid role");
        require(_userAddress != owner, "Cannot change owner role");

        Role oldRole = users[_userAddress].role;
        users[_userAddress].role = _newRole;

        emit RoleChanged(_userAddress, oldRole, _newRole);
    }

    /**
     * @notice Deactivate a user
     * @param _userAddress Address of the user to deactivate
     */
    function deactivateUser(address _userAddress) external onlyAdmin {
        require(users[_userAddress].role != Role.NONE, "User not registered");
        require(_userAddress != owner, "Cannot deactivate owner");
        require(users[_userAddress].isActive, "User already deactivated");

        users[_userAddress].isActive = false;
        emit UserDeactivated(_userAddress);
    }

    /**
     * @notice Activate a user
     * @param _userAddress Address of the user to activate
     */
    function activateUser(address _userAddress) external onlyAdmin {
        require(users[_userAddress].role != Role.NONE, "User not registered");
        require(!users[_userAddress].isActive, "User already active");

        users[_userAddress].isActive = true;
        emit UserActivated(_userAddress);
    }

    // ============================================================
    //                  PRODUCT MANAGEMENT
    // ============================================================

    /**
     * @notice Register a new product
     * @param _name Product name
     * @param _description Product description
     * @param _ipfsCID IPFS CID for product documents/metadata
     */
    function registerProduct(
        string memory _name,
        string memory _description,
        string memory _ipfsCID
    ) external onlyProducer onlyActiveUser returns (uint256) {
        require(bytes(_name).length > 0, "Product name is required");
        require(bytes(_ipfsCID).length > 0, "IPFS CID is required");

        productCount++;
        uint256 newProductId = productCount;

        products[newProductId] = Product({
            id: newProductId,
            name: _name,
            description: _description,
            ipfsCID: _ipfsCID,
            producer: msg.sender,
            registeredAt: block.timestamp,
            isActive: true
        });

        producerProducts[msg.sender].push(newProductId);

        emit ProductRegistered(newProductId, _name, msg.sender, _ipfsCID);
        return newProductId;
    }

    /**
     * @notice Update product information
     * @param _productId ID of the product to update
     * @param _name New product name
     * @param _description New product description
     * @param _ipfsCID New IPFS CID
     */
    function updateProduct(
        uint256 _productId,
        string memory _name,
        string memory _description,
        string memory _ipfsCID
    ) external productExists(_productId) onlyActiveUser {
        Product storage product = products[_productId];
        require(product.producer == msg.sender, "Only product owner can update");
        require(product.isActive, "Product is not active");
        require(bytes(_name).length > 0, "Product name is required");

        product.name = _name;
        product.description = _description;
        product.ipfsCID = _ipfsCID;

        emit ProductUpdated(_productId, _name, _ipfsCID);
    }

    /**
     * @notice Deactivate a product
     * @param _productId ID of the product to deactivate
     */
    function deactivateProduct(uint256 _productId) external productExists(_productId) {
        Product storage product = products[_productId];
        require(
            product.producer == msg.sender || users[msg.sender].role == Role.ADMIN || msg.sender == owner,
            "Not authorized"
        );
        require(product.isActive, "Product already deactivated");

        product.isActive = false;
        emit ProductDeactivated(_productId);
    }

    // ============================================================
    //                CERTIFICATION MANAGEMENT
    // ============================================================

    /**
     * @notice Issue a halal certificate for a product
     * @param _productId ID of the product to certify
     * @param _ipfsCID IPFS CID for certificate document
     * @param _notes Additional notes
     * @param _validDays Number of days the certificate is valid
     */
    function issueCertificate(
        uint256 _productId,
        string memory _ipfsCID,
        string memory _notes,
        uint256 _validDays
    ) external onlyAuditor onlyActiveUser productExists(_productId) returns (uint256) {
        require(products[_productId].isActive, "Product is not active");
        require(bytes(_ipfsCID).length > 0, "IPFS CID is required");
        require(_validDays > 0, "Valid days must be greater than 0");

        certificateCount++;
        uint256 newCertId = certificateCount;

        certificates[newCertId] = Certificate({
            id: newCertId,
            productId: _productId,
            auditor: msg.sender,
            ipfsCID: _ipfsCID,
            notes: _notes,
            issuedAt: block.timestamp,
            expiresAt: block.timestamp + (_validDays * 1 days),
            status: CertStatus.APPROVED
        });

        productCertificates[_productId].push(newCertId);
        auditorCertificates[msg.sender].push(newCertId);

        emit CertificateIssued(newCertId, _productId, msg.sender, CertStatus.APPROVED);
        emit CertificateApproved(newCertId, _productId, msg.sender);

        return newCertId;
    }

    /**
     * @notice Revoke a certificate
     * @param _certId ID of the certificate to revoke
     * @param _reason Reason for revocation
     */
    function revokeCertificate(
        uint256 _certId,
        string memory _reason
    ) external certificateExists(_certId) {
        Certificate storage cert = certificates[_certId];
        require(
            cert.auditor == msg.sender || users[msg.sender].role == Role.ADMIN || msg.sender == owner,
            "Not authorized to revoke"
        );
        require(cert.status == CertStatus.APPROVED, "Certificate is not active");

        cert.status = CertStatus.REVOKED;

        emit CertificateRevoked(_certId, cert.productId, msg.sender, _reason);
    }

    // ============================================================
    //                 SUPPLY CHAIN TRACKING
    // ============================================================

    /**
     * @notice Add a supply chain checkpoint for a product
     * @param _productId ID of the product
     * @param _location Location of the checkpoint
     * @param _action Action performed (e.g., "Produced", "Packed", "Shipped")
     * @param _ipfsCID IPFS CID for checkpoint evidence
     * @param _notes Additional notes
     */
    function addCheckpoint(
        uint256 _productId,
        string memory _location,
        string memory _action,
        string memory _ipfsCID,
        string memory _notes
    ) external onlyActiveUser productExists(_productId) returns (uint256) {
        require(products[_productId].isActive, "Product is not active");
        require(bytes(_location).length > 0, "Location is required");
        require(bytes(_action).length > 0, "Action is required");

        // Only producer, auditor, or admin can add checkpoints
        require(
            users[msg.sender].role == Role.PRODUCER ||
            users[msg.sender].role == Role.AUDITOR ||
            users[msg.sender].role == Role.ADMIN,
            "Not authorized to add checkpoint"
        );

        checkpointCount++;
        uint256 newCheckpointId = checkpointCount;

        checkpoints[newCheckpointId] = SupplyChainCheckpoint({
            id: newCheckpointId,
            productId: _productId,
            location: _location,
            action: _action,
            actor: msg.sender,
            timestamp: block.timestamp,
            ipfsCID: _ipfsCID,
            notes: _notes
        });

        productCheckpoints[_productId].push(newCheckpointId);

        emit CheckpointAdded(newCheckpointId, _productId, _location, _action, msg.sender);
        return newCheckpointId;
    }

    // ============================================================
    //                  VIEW FUNCTIONS (PUBLIC)
    // ============================================================

    /**
     * @notice Verify if a product has a valid (non-expired, non-revoked) certificate
     * @param _productId ID of the product to verify
     * @return isValid Whether the product has a valid certificate
     * @return certId The ID of the valid certificate (0 if none)
     * @return auditor Address of the certifying auditor
     * @return expiresAt Expiration timestamp
     */
    function verifyProduct(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (
            bool isValid,
            uint256 certId,
            address auditor,
            uint256 expiresAt
        )
    {
        uint256[] memory certIds = productCertificates[_productId];

        // Check from latest to oldest
        for (uint256 i = certIds.length; i > 0; i--) {
            Certificate memory cert = certificates[certIds[i - 1]];
            if (cert.status == CertStatus.APPROVED && cert.expiresAt > block.timestamp) {
                return (true, cert.id, cert.auditor, cert.expiresAt);
            }
        }

        return (false, 0, address(0), 0);
    }

    /**
     * @notice Get all certificate IDs for a product
     * @param _productId ID of the product
     */
    function getProductCertificates(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (uint256[] memory)
    {
        return productCertificates[_productId];
    }

    /**
     * @notice Get all checkpoint IDs for a product
     * @param _productId ID of the product
     */
    function getProductCheckpoints(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (uint256[] memory)
    {
        return productCheckpoints[_productId];
    }

    /**
     * @notice Get all product IDs for a producer
     * @param _producer Address of the producer
     */
    function getProducerProducts(address _producer) external view returns (uint256[] memory) {
        return producerProducts[_producer];
    }

    /**
     * @notice Get all certificate IDs issued by an auditor
     * @param _auditor Address of the auditor
     */
    function getAuditorCertificates(address _auditor) external view returns (uint256[] memory) {
        return auditorCertificates[_auditor];
    }

    /**
     * @notice Get user profile
     * @param _userAddress Address of the user
     */
    function getUserProfile(address _userAddress) external view returns (UserProfile memory) {
        return users[_userAddress];
    }

    /**
     * @notice Get product details
     * @param _productId ID of the product
     */
    function getProduct(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (Product memory)
    {
        return products[_productId];
    }

    /**
     * @notice Get certificate details
     * @param _certId ID of the certificate
     */
    function getCertificate(uint256 _certId)
        external
        view
        certificateExists(_certId)
        returns (Certificate memory)
    {
        return certificates[_certId];
    }

    /**
     * @notice Get checkpoint details
     * @param _checkpointId ID of the checkpoint
     */
    function getCheckpoint(uint256 _checkpointId) external view returns (SupplyChainCheckpoint memory) {
        require(_checkpointId > 0 && _checkpointId <= checkpointCount, "Checkpoint does not exist");
        return checkpoints[_checkpointId];
    }

    /**
     * @notice Get the current certificate status considering expiration
     * @param _certId Certificate ID
     */
    function getCertificateStatus(uint256 _certId)
        external
        view
        certificateExists(_certId)
        returns (CertStatus)
    {
        Certificate memory cert = certificates[_certId];
        if (cert.status == CertStatus.APPROVED && cert.expiresAt <= block.timestamp) {
            return CertStatus.EXPIRED;
        }
        return cert.status;
    }

    /**
     * @notice Get total system statistics
     */
    function getSystemStats()
        external
        view
        returns (
            uint256 totalProducts,
            uint256 totalCertificates,
            uint256 totalCheckpoints,
            uint256 totalUsers
        )
    {
        return (productCount, certificateCount, checkpointCount, userCount);
    }
}
