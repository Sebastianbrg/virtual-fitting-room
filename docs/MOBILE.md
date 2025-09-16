# iOS LiDAR Scanner Documentation

## Overview

The iOS LiDAR Scanner app provides precise body measurement capture using iPhone's advanced depth sensors. The app leverages ARKit and RealityKit to create accurate 3D body scans with 1-2cm precision, enabling realistic avatar generation for virtual try-on experiences.

## LiDAR Technology

### Supported Devices

**iPhone Models with LiDAR**:
- iPhone 12 Pro / Pro Max (2020)
- iPhone 13 Pro / Pro Max (2021)
- iPhone 14 Pro / Pro Max (2022)
- iPhone 15 Pro / Pro Max (2023)

**iPad Models with LiDAR**:
- iPad Pro 11" (3rd gen, 4th gen)
- iPad Pro 12.9" (5th gen, 6th gen)

### LiDAR Specifications

- **Range**: 0.2m to 5m
- **Accuracy**: ±1cm at 1m distance
- **Field of View**: 85° horizontal, 65° vertical
- **Resolution**: 320×240 depth points
- **Frame Rate**: 60fps depth capture
- **Technology**: Time-of-Flight (ToF) sensor

## System Requirements

### iOS Version
- **Minimum**: iOS 14.0
- **Recommended**: iOS 16.0 or later

### Hardware Requirements
- LiDAR-enabled iPhone or iPad
- A12 Bionic chip or newer
- 4GB RAM minimum
- 1GB free storage

### Permissions
- **Camera**: Required for AR session
- **Motion**: Required for device tracking
- **Photos**: Optional for saving scans

## App Architecture

### Core Components

```
VirtualFittingRoomApp
├── SceneKit Integration
│   ├── ARSCNView
│   ├── SCNScene
│   └── SCNRenderer
├── ARKit Framework
│   ├── ARSession
│   ├── ARWorldTrackingConfiguration
│   └── ARFrame Processing
├── RealityKit Engine
│   ├── AnchorEntity
│   ├── ModelEntity
│   └── MeshResource
├── Core ML Models
│   ├── BodyPoseDetection
│   ├── LandmarkIdentification
│   └── MeasurementExtraction
└── Networking Layer
    ├── API Client
    ├── Encryption Service
    └── Upload Manager
```

### Technology Stack

**Apple Frameworks**:
- **ARKit**: Augmented reality and spatial tracking
- **RealityKit**: 3D rendering and scene management
- **Core ML**: On-device machine learning
- **Vision**: Computer vision and image analysis
- **Metal**: GPU-accelerated graphics
- **Combine**: Reactive programming
- **SwiftUI**: Modern UI framework

**Third-Party Libraries**:
- **Alamofire**: Network communication
- **CryptoKit**: Encryption and security
- **Zip**: File compression
- **Charts**: Data visualization

## Scanning Process

### 1. Session Initialization

```swift
import ARKit
import RealityKit

class ScanningViewController: UIViewController {
    @IBOutlet var arView: ARView!
    private var arSession: ARSession!
    
    override func viewDidLoad() {
        super.viewDidLoad()
        setupARSession()
    }
    
    private func setupARSession() {
        arSession = arView.session
        
        let configuration = ARWorldTrackingConfiguration()
        configuration.sceneReconstruction = .meshWithClassification
        configuration.frameSemantics = [.personSegmentation, .personSegmentationWithDepth]
        
        if ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) {
            arSession.run(configuration)
        } else {
            showError("LiDAR not supported on this device")
        }
    }
}
```

### 2. Person Detection and Tracking

```swift
class PersonDetector: NSObject, ARSessionDelegate {
    private var bodyAnchor: ARBodyAnchor?
    private var meshAnchors: [ARMeshAnchor] = []
    
    func session(_ session: ARSession, didAdd anchors: [ARAnchor]) {
        for anchor in anchors {
            if let bodyAnchor = anchor as? ARBodyAnchor {
                self.bodyAnchor = bodyAnchor
                startBodyTracking(bodyAnchor)
            } else if let meshAnchor = anchor as? ARMeshAnchor {
                meshAnchors.append(meshAnchor)
                processMeshData(meshAnchor)
            }
        }
    }
    
    private func startBodyTracking(_ bodyAnchor: ARBodyAnchor) {
        let skeleton = bodyAnchor.skeleton
        let jointNames = skeleton.definition.jointNames
        
        // Extract key body landmarks
        let landmarks = extractBodyLandmarks(from: skeleton)
        delegate?.didDetectBodyLandmarks(landmarks)
    }
}
```

### 3. 3D Mesh Generation

```swift
class MeshProcessor {
    func processARMeshAnchor(_ meshAnchor: ARMeshAnchor) -> BodyMesh? {
        let geometry = meshAnchor.geometry
        let vertices = geometry.vertices
        let faces = geometry.faces
        let classification = geometry.classification
        
        // Filter for human body vertices
        let bodyVertices = filterBodyVertices(vertices: vertices, 
                                            classification: classification)
        
        // Create 3D mesh
        let mesh = createBodyMesh(vertices: bodyVertices, faces: faces)
        
        // Clean and optimize mesh
        let optimizedMesh = optimizeMesh(mesh)
        
        return optimizedMesh
    }
    
    private func filterBodyVertices(vertices: ARGeometrySource, 
                                  classification: ARGeometrySource?) -> [SIMD3<Float>] {
        guard let classificationData = classification else {
            return extractAllVertices(from: vertices)
        }
        
        let vertexArray = extractVertices(from: vertices)
        let classificationArray = extractClassification(from: classificationData)
        
        return vertexArray.enumerated().compactMap { index, vertex in
            let classification = ARMeshClassification(rawValue: classificationArray[index])
            return classification == .person ? vertex : nil
        }
    }
}
```

### 4. Body Measurement Extraction

```swift
struct BodyMeasurements {
    let height: Float
    let chest: Float
    let waist: Float
    let hips: Float
    let shoulderWidth: Float
    let armLength: Float
    let legLength: Float
    let neckCircumference: Float
    let timestamp: Date
    let scanId: String
    let confidence: Float
}

class MeasurementExtractor {
    func extractMeasurements(from mesh: BodyMesh, 
                           landmarks: BodyLandmarks) -> BodyMeasurements {
        
        // Calculate height from head to foot
        let height = calculateHeight(landmarks: landmarks)
        
        // Calculate circumferences using mesh cross-sections
        let chest = calculateChestCircumference(mesh: mesh, landmarks: landmarks)
        let waist = calculateWaistCircumference(mesh: mesh, landmarks: landmarks)
        let hips = calculateHipCircumference(mesh: mesh, landmarks: landmarks)
        
        // Calculate limb measurements
        let shoulderWidth = calculateShoulderWidth(landmarks: landmarks)
        let armLength = calculateArmLength(landmarks: landmarks)
        let legLength = calculateLegLength(landmarks: landmarks)
        
        return BodyMeasurements(
            height: height,
            chest: chest,
            waist: waist,
            hips: hips,
            shoulderWidth: shoulderWidth,
            armLength: armLength,
            legLength: legLength,
            neckCircumference: calculateNeckCircumference(mesh: mesh, landmarks: landmarks),
            timestamp: Date(),
            scanId: UUID().uuidString,
            confidence: calculateConfidence(mesh: mesh, landmarks: landmarks)
        )
    }
    
    private func calculateChestCircumference(mesh: BodyMesh, 
                                           landmarks: BodyLandmarks) -> Float {
        // Find chest level plane
        let chestLevel = (landmarks.leftShoulder.y + landmarks.rightShoulder.y) / 2
        
        // Extract cross-section at chest level
        let crossSection = extractCrossSection(mesh: mesh, atHeight: chestLevel)
        
        // Calculate circumference of cross-section
        return calculateCircumference(points: crossSection)
    }
}
```

## User Interface

### SwiftUI Implementation

**Main Scanning View**:
```swift
struct ScanningView: View {
    @StateObject private var scanningManager = ScanningManager()
    @State private var scanProgress: Double = 0
    @State private var showingResults = false
    
    var body: some View {
        ZStack {
            // AR Camera View
            ARViewContainer(scanningManager: scanningManager)
                .edgesIgnoringSafeArea(.all)
            
            // Overlay UI
            VStack {
                // Top instruction bar
                HStack {
                    Button("Cancel") {
                        scanningManager.cancelScan()
                    }
                    .foregroundColor(.white)
                    
                    Spacer()
                    
                    Text("Position yourself in the frame")
                        .foregroundColor(.white)
                        .font(.headline)
                    
                    Spacer()
                    
                    Button("Info") {
                        showingHelp = true
                    }
                    .foregroundColor(.white)
                }
                .padding()
                
                Spacer()
                
                // Scanning guidance
                if scanningManager.isScanning {
                    ScanningGuidanceView(
                        progress: scanProgress,
                        currentInstruction: scanningManager.currentInstruction
                    )
                }
                
                // Bottom controls
                HStack {
                    if !scanningManager.isScanning {
                        Button(action: startScan) {
                            Circle()
                                .fill(Color.red)
                                .frame(width: 80, height: 80)
                                .overlay(
                                    Circle()
                                        .stroke(Color.white, lineWidth: 4)
                                )
                        }
                    } else {
                        ProgressView("Scanning...")
                            .progressViewStyle(CircularProgressViewStyle(tint: .white))
                            .scaleEffect(1.5)
                    }
                }
                .padding(.bottom, 50)
            }
        }
        .onReceive(scanningManager.$scanProgress) { progress in
            scanProgress = progress
        }
        .onReceive(scanningManager.$scanCompleted) { completed in
            if completed {
                showingResults = true
            }
        }
        .sheet(isPresented: $showingResults) {
            ScanResultsView(measurements: scanningManager.measurements)
        }
    }
    
    private func startScan() {
        hapticFeedback()
        scanningManager.startScanning()
    }
}
```

**Scanning Guidance Component**:
```swift
struct ScanningGuidanceView: View {
    let progress: Double
    let currentInstruction: String
    
    var body: some View {
        VStack(spacing: 20) {
            // Progress ring
            ZStack {
                Circle()
                    .stroke(Color.white.opacity(0.3), lineWidth: 8)
                    .frame(width: 120, height: 120)
                
                Circle()
                    .trim(from: 0, to: progress)
                    .stroke(Color.blue, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                    .frame(width: 120, height: 120)
                    .rotationEffect(.degrees(-90))
                    .animation(.easeInOut(duration: 0.5), value: progress)
                
                Text("\(Int(progress * 100))%")
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.white)
            }
            
            // Instruction text
            Text(currentInstruction)
                .font(.title3)
                .foregroundColor(.white)
                .multilineTextAlignment(.center)
                .padding(.horizontal)
                .background(
                    RoundedRectangle(cornerRadius: 12)
                        .fill(Color.black.opacity(0.6))
                        .padding(.horizontal, -16)
                        .padding(.vertical, -8)
                )
        }
    }
}
```

### Scanning Instructions

**Step-by-Step Process**:

1. **Initial Setup**
   - "Stand 2-3 feet from your device"
   - "Ensure good lighting"
   - "Remove bulky clothing"

2. **Body Positioning**
   - "Stand straight with arms slightly away from body"
   - "Look straight ahead"
   - "Keep feet shoulder-width apart"

3. **Scanning Process**
   - "Hold still while we capture your front"
   - "Slowly turn 90° to your right"
   - "Hold still for side capture"
   - "Continue turning for back capture"
   - "Complete the 360° turn"

4. **Quality Check**
   - "Reviewing scan quality..."
   - "All measurements captured successfully!"

## Data Processing Pipeline

### 1. Raw Data Capture

```swift
class DataCaptureManager {
    private var capturedFrames: [ARFrame] = []
    private var meshData: [ARMeshAnchor] = []
    private var bodyPoses: [ARBodyAnchor] = []
    
    func processARFrame(_ frame: ARFrame) {
        // Capture depth data
        if let depthData = frame.sceneDepth {
            processDepthData(depthData)
        }
        
        // Capture RGB image
        let pixelBuffer = frame.capturedImage
        processRGBData(pixelBuffer)
        
        // Track body pose
        if let bodyAnchor = frame.anchors.first(where: { $0 is ARBodyAnchor }) as? ARBodyAnchor {
            bodyPoses.append(bodyAnchor)
        }
    }
    
    private func processDepthData(_ depthData: ARDepthData) {
        let depthMap = depthData.depthMap
        let confidenceMap = depthData.confidenceMap
        
        // Filter high-confidence depth points
        let filteredDepth = filterDepthData(depthMap: depthMap, 
                                          confidenceMap: confidenceMap)
        
        // Convert to point cloud
        let pointCloud = createPointCloud(from: filteredDepth)
        
        // Store for processing
        storePointCloudData(pointCloud)
    }
}
```

### 2. Machine Learning Processing

```swift
class MLProcessor {
    private let bodySegmentationModel: VNCoreMLModel
    private let landmarkDetectionModel: VNCoreMLModel
    
    init() throws {
        // Load Core ML models
        let bodySegmentationMLModel = try BodySegmentation().model
        bodySegmentationModel = try VNCoreMLModel(for: bodySegmentationMLModel)
        
        let landmarkMLModel = try LandmarkDetection().model
        landmarkDetectionModel = try VNCoreMLModel(for: landmarkMLModel)
    }
    
    func processBodySegmentation(image: CVPixelBuffer) -> VNPixelBufferObservation? {
        let request = VNCoreMLRequest(model: bodySegmentationModel)
        let handler = VNImageRequestHandler(cvPixelBuffer: image)
        
        try? handler.perform([request])
        
        return request.results?.first as? VNPixelBufferObservation
    }
    
    func detectBodyLandmarks(image: CVPixelBuffer) -> [VNHumanBodyPoseObservation]? {
        let request = VNDetectHumanBodyPoseRequest()
        let handler = VNImageRequestHandler(cvPixelBuffer: image)
        
        try? handler.perform([request])
        
        return request.results
    }
}
```

### 3. Measurement Calculation Algorithms

```swift
extension MeasurementExtractor {
    private func calculateHeight(landmarks: BodyLandmarks) -> Float {
        let headTop = landmarks.head.position
        let leftAnkle = landmarks.leftAnkle.position
        let rightAnkle = landmarks.rightAnkle.position
        
        // Take average of ankle positions
        let feetCenter = (leftAnkle + rightAnkle) / 2
        
        // Calculate distance
        return distance(from: headTop, to: feetCenter)
    }
    
    private func calculateCircumference(points: [SIMD3<Float>]) -> Float {
        guard points.count >= 3 else { return 0 }
        
        // Sort points by angle around center
        let center = calculateCentroid(points: points)
        let sortedPoints = sortPointsByAngle(points: points, center: center)
        
        // Calculate perimeter
        var perimeter: Float = 0
        for i in 0..<sortedPoints.count {
            let nextIndex = (i + 1) % sortedPoints.count
            perimeter += distance(from: sortedPoints[i], to: sortedPoints[nextIndex])
        }
        
        return perimeter
    }
    
    private func extractCrossSection(mesh: BodyMesh, atHeight height: Float) -> [SIMD3<Float>] {
        let tolerance: Float = 0.02 // 2cm tolerance
        
        return mesh.vertices.filter { vertex in
            abs(vertex.y - height) <= tolerance
        }
    }
}
```

## Privacy & Security

### Data Protection

**On-Device Processing**:
```swift
class PrivacyManager {
    // All processing happens locally
    static let shared = PrivacyManager()
    
    private init() {}
    
    func processDataLocally<T>(_ data: Data, 
                              processor: @escaping (Data) -> T) -> T {
        // Ensure processing happens on device
        return processor(data)
    }
    
    func shouldShareData() -> Bool {
        return UserDefaults.standard.bool(forKey: "data_sharing_enabled")
    }
    
    func anonymizeData(_ measurements: BodyMeasurements) -> AnonymizedMeasurements {
        return AnonymizedMeasurements(
            measurements: measurements,
            userId: nil, // Remove user identification
            sessionId: UUID().uuidString // Generate anonymous session ID
        )
    }
}
```

**Encryption for Transmission**:
```swift
class EncryptionService {
    private let keychain = Keychain(service: "com.vfr.scanner")
    
    func encryptMeasurements(_ measurements: BodyMeasurements) throws -> EncryptedData {
        let jsonData = try JSONEncoder().encode(measurements)
        
        // Generate unique encryption key
        let key = SymmetricKey(size: .bits256)
        
        // Encrypt data
        let sealedBox = try AES.GCM.seal(jsonData, using: key)
        
        // Store key securely
        try storeKey(key, for: measurements.scanId)
        
        return EncryptedData(
            encryptedData: sealedBox.ciphertext,
            nonce: sealedBox.nonce,
            authTag: sealedBox.tag
        )
    }
    
    private func storeKey(_ key: SymmetricKey, for scanId: String) throws {
        let keyData = key.withUnsafeBytes { Data($0) }
        try keychain.set(keyData, key: "scan_key_\(scanId)")
    }
}
```

### User Consent

```swift
struct PrivacyConsentView: View {
    @Binding var hasConsented: Bool
    
    var body: some View {
        VStack(spacing: 24) {
            Image(systemName: "lock.shield")
                .font(.system(size: 60))
                .foregroundColor(.blue)
            
            Text("Privacy & Data Protection")
                .font(.title)
                .fontWeight(.bold)
            
            VStack(alignment: .leading, spacing: 16) {
                PrivacyPointView(
                    icon: "iphone",
                    title: "On-Device Processing",
                    description: "All scanning happens locally on your device"
                )
                
                PrivacyPointView(
                    icon: "trash",
                    title: "Data Deletion",
                    description: "Raw scan data is automatically deleted after processing"
                )
                
                PrivacyPointView(
                    icon: "lock",
                    title: "Encrypted Transmission",
                    description: "Only encrypted measurements are sent to our servers"
                )
                
                PrivacyPointView(
                    icon: "person.badge.shield.checkmark",
                    title: "No Personal Identification",
                    description: "Measurements are not linked to your personal identity"
                )
            }
            
            Toggle("I agree to the privacy policy", isOn: $hasConsented)
                .toggleStyle(SwitchToggleStyle(tint: .blue))
            
            Button("Continue") {
                // Proceed to scanning
            }
            .disabled(!hasConsented)
            .buttonStyle(PrimaryButtonStyle())
        }
        .padding()
    }
}
```

## Error Handling & Quality Assurance

### Scan Quality Validation

```swift
class ScanQualityValidator {
    func validateScanQuality(_ scanData: ScanData) -> ScanQualityResult {
        var issues: [ScanIssue] = []
        var overallScore: Float = 1.0
        
        // Check mesh completeness
        let completeness = checkMeshCompleteness(scanData.mesh)
        if completeness < 0.8 {
            issues.append(.incompleteMesh)
            overallScore *= 0.7
        }
        
        // Check landmark detection confidence
        let landmarkConfidence = checkLandmarkConfidence(scanData.landmarks)
        if landmarkConfidence < 0.8 {
            issues.append(.lowLandmarkConfidence)
            overallScore *= 0.8
        }
        
        // Check for motion blur
        if detectMotionBlur(scanData.frames) {
            issues.append(.motionBlur)
            overallScore *= 0.6
        }
        
        // Check lighting conditions
        if checkLightingQuality(scanData.frames) < 0.5 {
            issues.append(.poorLighting)
            overallScore *= 0.7
        }
        
        return ScanQualityResult(
            score: overallScore,
            issues: issues,
            isAcceptable: overallScore >= 0.7
        )
    }
    
    private func checkMeshCompleteness(_ mesh: BodyMesh) -> Float {
        let expectedVertexCount = 5000 // Minimum expected vertices
        let actualVertexCount = mesh.vertices.count
        
        return min(Float(actualVertexCount) / Float(expectedVertexCount), 1.0)
    }
}
```

### Error Recovery

```swift
class ErrorRecoveryManager {
    func handleScanError(_ error: ScanError) -> RecoveryAction {
        switch error {
        case .noLiDARSupport:
            return .showUnsupportedDeviceMessage
            
        case .insufficientLighting:
            return .suggestBetterLighting
            
        case .motionTooFast:
            return .suggestSlowerMovement
            
        case .bodyNotDetected:
            return .suggestRepositioning
            
        case .scanIncomplete:
            return .offerRescan
            
        case .networkError:
            return .retryScan
        }
    }
    
    func provideFeedback(for action: RecoveryAction) {
        switch action {
        case .suggestBetterLighting:
            showGuidance("Please move to a well-lit area and try again")
            
        case .suggestSlowerMovement:
            showGuidance("Please move more slowly during scanning")
            
        case .suggestRepositioning:
            showGuidance("Please step back and ensure your full body is visible")
            
        case .offerRescan:
            showRescanOption()
            
        default:
            showGenericError()
        }
    }
}
```

## Testing & Validation

### Unit Testing

```swift
import XCTest
@testable import VirtualFittingRoomScanner

class MeasurementExtractorTests: XCTestCase {
    var measurementExtractor: MeasurementExtractor!
    
    override func setUp() {
        super.setUp()
        measurementExtractor = MeasurementExtractor()
    }
    
    func testHeightCalculation() {
        let mockLandmarks = createMockLandmarks()
        let height = measurementExtractor.calculateHeight(landmarks: mockLandmarks)
        
        // Test with known values
        XCTAssertEqual(height, 1.75, accuracy: 0.01) // 175cm ± 1cm
    }
    
    func testCircumferenceCalculation() {
        let mockPoints = createCircularPoints(radius: 0.5) // 50cm radius
        let circumference = measurementExtractor.calculateCircumference(points: mockPoints)
        
        let expectedCircumference: Float = 2 * Float.pi * 0.5
        XCTAssertEqual(circumference, expectedCircumference, accuracy: 0.02)
    }
    
    private func createMockLandmarks() -> BodyLandmarks {
        return BodyLandmarks(
            head: SIMD3<Float>(0, 1.75, 0),
            leftShoulder: SIMD3<Float>(-0.2, 1.5, 0),
            rightShoulder: SIMD3<Float>(0.2, 1.5, 0),
            leftAnkle: SIMD3<Float>(-0.1, 0, 0),
            rightAnkle: SIMD3<Float>(0.1, 0, 0)
        )
    }
}
```

### Integration Testing

```swift
class ScanningIntegrationTests: XCTestCase {
    func testFullScanningPipeline() {
        let expectation = XCTestExpectation(description: "Complete scanning process")
        
        let scanningManager = ScanningManager()
        
        scanningManager.onScanCompleted = { measurements in
            XCTAssertNotNil(measurements)
            XCTAssertGreaterThan(measurements.height, 0)
            XCTAssertGreaterThan(measurements.chest, 0)
            XCTAssertGreaterThan(measurements.confidence, 0.7)
            expectation.fulfill()
        }
        
        // Simulate scanning process with mock data
        scanningManager.startScanning()
        
        wait(for: [expectation], timeout: 10.0)
    }
}
```

## Performance Optimization

### Memory Management

```swift
class MemoryManager {
    private var scanDataCache: [String: ScanData] = [:]
    private let maxCacheSize = 100 * 1024 * 1024 // 100MB
    
    func optimizeMemoryUsage() {
        // Clean up old AR frames
        cleanupOldFrames()
        
        // Reduce mesh resolution for distant objects
        optimizeMeshResolution()
        
        // Clear unused textures
        clearUnusedTextures()
        
        // Force garbage collection
        autoreleasepool {
            // Perform memory-intensive operations
        }
    }
    
    private func cleanupOldFrames() {
        let cutoffTime = Date().addingTimeInterval(-30) // Keep last 30 seconds
        
        scanDataCache = scanDataCache.filter { _, scanData in
            scanData.timestamp > cutoffTime
        }
    }
}
```

### Battery Optimization

```swift
class BatteryOptimizer {
    func optimizeForBatteryLife() {
        // Reduce frame rate when not actively scanning
        adjustFrameRate()
        
        // Disable unnecessary sensors
        configureSensorUsage()
        
        // Optimize rendering pipeline
        optimizeRendering()
    }
    
    private func adjustFrameRate() {
        if ProcessInfo.processInfo.isLowPowerModeEnabled {
            // Reduce to 30fps in low power mode
            ARWorldTrackingConfiguration().frameRate = 30
        }
    }
}
```

## Deployment

### App Store Configuration

**Info.plist Settings**:
```xml
<key>NSCameraUsageDescription</key>
<string>Camera access is required for body scanning using LiDAR technology</string>

<key>NSMotionUsageDescription</key>
<string>Motion sensors are used for accurate body tracking during scanning</string>

<key>UIRequiredDeviceCapabilities</key>
<array>
    <string>armv7</string>
    <string>lidar-scanner</string>
</array>

<key>LSMinimumSystemVersion</key>
<string>14.0</string>
```

**Build Settings**:
```bash
# Xcode build configuration
IPHONEOS_DEPLOYMENT_TARGET = 14.0
SUPPORTED_PLATFORMS = iphoneos iphonesimulator
ARCHS = arm64
CODE_SIGN_STYLE = Automatic
DEVELOPMENT_TEAM = YOUR_TEAM_ID
```

### Distribution

```bash
# Build for App Store
xcodebuild -workspace VirtualFittingRoom.xcworkspace \
           -scheme VirtualFittingRoom \
           -configuration Release \
           -destination generic/platform=iOS \
           archive -archivePath build/VirtualFittingRoom.xcarchive

# Export for App Store
xcodebuild -exportArchive \
           -archivePath build/VirtualFittingRoom.xcarchive \
           -exportPath build/ \
           -exportOptionsPlist ExportOptions.plist
```

---

This documentation provides comprehensive guidance for developing, testing, and deploying the iOS LiDAR Scanner app. For integration with the web platform, see the [API Documentation](API.md) and [Frontend Documentation](FRONTEND.md).