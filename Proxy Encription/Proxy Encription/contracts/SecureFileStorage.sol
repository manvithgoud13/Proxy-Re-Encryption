// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title SecureFileStorage
 * @dev Blockchain-based file metadata and access control for AFGH proxy re-encryption
 */
contract SecureFileStorage {
    
    struct FileMetadata {
        uint256 fileId;
        string ipfsCid;
        address owner;
        uint256 uploadTimestamp;
        bool exists;
    }
    
    struct AccessPermission {
        address user;
        uint256 expiryTime;
        bool active;
        uint256 grantedAt;
    }
    
    // State variables
    uint256 private fileCounter;
    
    // Mappings
    mapping(uint256 => FileMetadata) public files;
    mapping(uint256 => mapping(address => AccessPermission)) public accessControl;
    mapping(address => uint256[]) public userFiles;
    mapping(address => uint256[]) public sharedWithUser;
    
    // Events
    event FileUploaded(
        uint256 indexed fileId,
        string ipfsCid,
        address indexed owner,
        uint256 timestamp
    );
    
    event AccessGranted(
        uint256 indexed fileId,
        address indexed owner,
        address indexed user,
        uint256 expiryTime,
        uint256 timestamp
    );
    
    event AccessRevoked(
        uint256 indexed fileId,
        address indexed owner,
        address indexed user,
        uint256 timestamp
    );
    
    event FileDeleted(
        uint256 indexed fileId,
        address indexed owner,
        uint256 timestamp
    );
    
    // Modifiers
    modifier onlyOwner(uint256 _fileId) {
        require(files[_fileId].exists, "File does not exist");
        require(files[_fileId].owner == msg.sender, "Only owner can perform this action");
        _;
    }
    
    modifier fileExists(uint256 _fileId) {
        require(files[_fileId].exists, "File does not exist");
        _;
    }
    
    /**
     * @dev Upload a new encrypted file
     * @param _ipfsCid IPFS content identifier of the encrypted file
     * @return fileId Unique identifier for the uploaded file
     */
    function uploadFile(string memory _ipfsCid) external returns (uint256) {
        require(bytes(_ipfsCid).length > 0, "IPFS CID cannot be empty");
        
        fileCounter++;
        uint256 newFileId = fileCounter;
        
        files[newFileId] = FileMetadata({
            fileId: newFileId,
            ipfsCid: _ipfsCid,
            owner: msg.sender,
            uploadTimestamp: block.timestamp,
            exists: true
        });
        
        userFiles[msg.sender].push(newFileId);
        
        emit FileUploaded(newFileId, _ipfsCid, msg.sender, block.timestamp);
        
        return newFileId;
    }
    
    /**
     * @dev Grant access to a user for a specific file
     * @param _fileId File identifier
     * @param _user Address of the user to grant access
     * @param _expiryTime Unix timestamp when access expires (0 for no expiry)
     */
    function grantAccess(
        uint256 _fileId,
        address _user,
        uint256 _expiryTime
    ) external onlyOwner(_fileId) {
        require(_user != address(0), "Invalid user address");
        require(_user != msg.sender, "Cannot grant access to yourself");
        
        if (_expiryTime > 0) {
            require(_expiryTime > block.timestamp, "Expiry time must be in the future");
        }
        
        // If user doesn't have access yet, add to shared list
        if (!accessControl[_fileId][_user].active) {
            sharedWithUser[_user].push(_fileId);
        }
        
        accessControl[_fileId][_user] = AccessPermission({
            user: _user,
            expiryTime: _expiryTime,
            active: true,
            grantedAt: block.timestamp
        });
        
        emit AccessGranted(_fileId, msg.sender, _user, _expiryTime, block.timestamp);
    }
    
    /**
     * @dev Revoke access from a user
     * @param _fileId File identifier
     * @param _user Address of the user to revoke access from
     */
    function revokeAccess(uint256 _fileId, address _user) 
        external 
        onlyOwner(_fileId) 
    {
        require(accessControl[_fileId][_user].active, "User does not have access");
        
        accessControl[_fileId][_user].active = false;
        
        emit AccessRevoked(_fileId, msg.sender, _user, block.timestamp);
    }
    
    /**
     * @dev Check if a user has valid access to a file
     * @param _fileId File identifier
     * @param _user Address of the user to check
     * @return hasAccess True if user has valid access
     */
    function checkAccess(uint256 _fileId, address _user) 
        external 
        view 
        fileExists(_fileId)
        returns (bool) 
    {
        // Owner always has access
        if (files[_fileId].owner == _user) {
            return true;
        }
        
        AccessPermission memory permission = accessControl[_fileId][_user];
        
        if (!permission.active) {
            return false;
        }
        
        // Check expiry (0 means no expiry)
        if (permission.expiryTime > 0 && block.timestamp > permission.expiryTime) {
            return false;
        }
        
        return true;
    }
    
    /**
     * @dev Get file metadata
     * @param _fileId File identifier
     * @return File metadata struct
     */
    function getFileMetadata(uint256 _fileId) 
        external 
        view 
        fileExists(_fileId)
        returns (FileMetadata memory) 
    {
        return files[_fileId];
    }
    
    /**
     * @dev Get all files owned by a user
     * @param _owner Owner address
     * @return Array of file IDs
     */
    function getUserFiles(address _owner) external view returns (uint256[] memory) {
        return userFiles[_owner];
    }
    
    /**
     * @dev Get all files shared with a user
     * @param _user User address
     * @return Array of file IDs
     */
    function getSharedFiles(address _user) external view returns (uint256[] memory) {
        return sharedWithUser[_user];
    }
    
    /**
     * @dev Get access permission details
     * @param _fileId File identifier
     * @param _user User address
     * @return Access permission struct
     */
    function getAccessPermission(uint256 _fileId, address _user)
        external
        view
        fileExists(_fileId)
        returns (AccessPermission memory)
    {
        return accessControl[_fileId][_user];
    }
    
    /**
     * @dev Delete a file (only owner)
     * @param _fileId File identifier
     */
    function deleteFile(uint256 _fileId) external onlyOwner(_fileId) {
        files[_fileId].exists = false;
        
        emit FileDeleted(_fileId, msg.sender, block.timestamp);
    }
    
    /**
     * @dev Get total number of files
     * @return Total file count
     */
    function getTotalFiles() external view returns (uint256) {
        return fileCounter;
    }
}
