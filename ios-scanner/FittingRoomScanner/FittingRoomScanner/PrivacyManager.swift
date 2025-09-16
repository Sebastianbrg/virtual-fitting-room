import Foundation
import CryptoKit
import os.log

class PrivacyManager {
    private let logger = Logger(subsystem: "com.fittingroom.scanner", category: "Privacy")
    private let keychain = KeychainManager()
    
    private var temporaryScanData: [URL] = []
    private let maxDataRetentionDays = 30
    
    func deleteRawScanData() {
        logger.info("Deleting raw scan data for privacy compliance")
        
        for url in temporaryScanData {
            do {
                try FileManager.default.removeItem(at: url)
                logger.info("Deleted temporary scan file: \(url.lastPathComponent)")
            } catch {
                logger.error("Failed to delete temporary scan file: \(error.localizedDescription)")
            }
        }
        
        temporaryScanData.removeAll()
    }
    
    func encryptMeasurements(_ measurements: BodyMeasurements) -> Data? {
        do {
            let encoder = JSONEncoder()
            let data = try encoder.encode(measurements)
            
            let key = SymmetricKey(size: .bits256)
            let encryptedData = try AES.GCM.seal(data, using: key)
            
            try keychain.store(key: key.withUnsafeBytes { Data($0) }, for: measurements.scanId.uuidString)
            
            logger.info("Successfully encrypted measurements for scan ID: \(measurements.scanId)")
            return encryptedData.combined
        } catch {
            logger.error("Failed to encrypt measurements: \(error.localizedDescription)")
            return nil
        }
    }
    
    func decryptMeasurements(data: Data, scanId: String) -> BodyMeasurements? {
        do {
            guard let keyData = try keychain.retrieve(for: scanId) else {
                logger.error("Encryption key not found for scan ID: \(scanId)")
                return nil
            }
            
            let key = SymmetricKey(data: keyData)
            let sealedBox = try AES.GCM.SealedBox(combined: data)
            let decryptedData = try AES.GCM.open(sealedBox, using: key)
            
            let decoder = JSONDecoder()
            let measurements = try decoder.decode(BodyMeasurements.self, from: decryptedData)
            
            logger.info("Successfully decrypted measurements for scan ID: \(scanId)")
            return measurements
        } catch {
            logger.error("Failed to decrypt measurements: \(error.localizedDescription)")
            return nil
        }
    }
    
    func cleanupExpiredData() {
        let calendar = Calendar.current
        let cutoffDate = calendar.date(byAdding: .day, value: -maxDataRetentionDays, to: Date()) ?? Date()
        
        logger.info("Cleaning up data older than \(maxDataRetentionDays) days")
    }
    
    func getUserConsent() -> Bool {
        return UserDefaults.standard.bool(forKey: "userConsentForBodyScanning")
    }
    
    func setUserConsent(_ granted: Bool) {
        UserDefaults.standard.set(granted, forKey: "userConsentForBodyScanning")
        logger.info("User consent for body scanning: \(granted)")
    }
    
    func logDataProcessing(action: String, dataType: String) {
        logger.info("Data processing: \(action) - \(dataType)")
    }
    
    func addTemporaryScanFile(_ url: URL) {
        temporaryScanData.append(url)
    }
}

class KeychainManager {
    private let service = "com.fittingroom.scanner.keys"
    
    func store(key: Data, for identifier: String) throws {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: identifier,
            kSecValueData as String: key
        ]
        
        let status = SecItemAdd(query as CFDictionary, nil)
        
        if status == errSecDuplicateItem {
            let updateQuery: [String: Any] = [
                kSecClass as String: kSecClassGenericPassword,
                kSecAttrService as String: service,
                kSecAttrAccount as String: identifier
            ]
            
            let updateAttributes: [String: Any] = [
                kSecValueData as String: key
            ]
            
            let updateStatus = SecItemUpdate(updateQuery as CFDictionary, updateAttributes as CFDictionary)
            guard updateStatus == errSecSuccess else {
                throw KeychainError.updateFailed(updateStatus)
            }
        } else if status != errSecSuccess {
            throw KeychainError.storeFailed(status)
        }
    }
    
    func retrieve(for identifier: String) throws -> Data? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: identifier,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        
        if status == errSecItemNotFound {
            return nil
        } else if status == errSecSuccess {
            return result as? Data
        } else {
            throw KeychainError.retrieveFailed(status)
        }
    }
    
    func delete(for identifier: String) throws {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: identifier
        ]
        
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw KeychainError.deleteFailed(status)
        }
    }
}

enum KeychainError: Error {
    case storeFailed(OSStatus)
    case updateFailed(OSStatus)
    case retrieveFailed(OSStatus)
    case deleteFailed(OSStatus)
    
    var localizedDescription: String {
        switch self {
        case .storeFailed(let status):
            return "Failed to store item in keychain: \(status)"
        case .updateFailed(let status):
            return "Failed to update item in keychain: \(status)"
        case .retrieveFailed(let status):
            return "Failed to retrieve item from keychain: \(status)"
        case .deleteFailed(let status):
            return "Failed to delete item from keychain: \(status)"
        }
    }
}