import ARKit
import RealityKit
import simd
import Combine

class LiDARScannerManager: NSObject, ObservableObject {
    @Published var scanQuality: ScanQuality = .poor
    @Published var isScanning = false
    @Published var scanProgress: Float = 0.0
    @Published var statusMessage = "Ready to scan"
    
    private var arSession: ARSession?
    private var pointCloudData: [PointCloudData] = []
    private var scanStartTime: Date?
    private let privacyManager = PrivacyManager()
    
    func startScanning(session: ARSession) {
        self.arSession = session
        self.isScanning = true
        self.scanStartTime = Date()
        self.pointCloudData.removeAll()
        self.statusMessage = "Scanning in progress..."
        
        let configuration = ARWorldTrackingConfiguration()
        configuration.frameSemantics = [.sceneDepth, .smoothedSceneDepth]
        configuration.sceneReconstruction = .mesh
        
        session.run(configuration, options: [.resetTracking, .removeExistingAnchors])
    }
    
    func stopScanning() {
        isScanning = false
        statusMessage = "Processing scan data..."
        arSession?.pause()
    }
    
    func processScanData() -> BodyMeasurements? {
        guard !pointCloudData.isEmpty else {
            statusMessage = "No scan data available"
            return nil
        }
        
        let measurements = extractBodyMeasurements(from: pointCloudData)
        
        privacyManager.deleteRawScanData()
        
        statusMessage = "Scan completed successfully"
        return measurements
    }
}

extension LiDARScannerManager: ARSessionDelegate {
    func session(_ session: ARSession, didUpdate frame: ARFrame) {
        guard isScanning else { return }
        
        guard let sceneDepth = frame.sceneDepth else { return }
        
        let depthMap = sceneDepth.depthMap
        let confidenceMap = sceneDepth.confidenceMap
        
        let pointCloud = extractPointCloud(from: depthMap, confidenceMap: confidenceMap, camera: frame.camera)
        
        if !pointCloud.points.isEmpty {
            pointCloudData.append(pointCloud)
            updateScanQuality(pointCloud)
            updateScanProgress()
        }
    }
    
    private func extractPointCloud(from depthMap: CVPixelBuffer, confidenceMap: CVPixelBuffer, camera: ARCamera) -> PointCloudData {
        var points: [simd_float3] = []
        var confidences: [Float] = []
        
        CVPixelBufferLockBaseAddress(depthMap, .readOnly)
        CVPixelBufferLockBaseAddress(confidenceMap, .readOnly)
        
        defer {
            CVPixelBufferUnlockBaseAddress(depthMap, .readOnly)
            CVPixelBufferUnlockBaseAddress(confidenceMap, .readOnly)
        }
        
        let depthWidth = CVPixelBufferGetWidth(depthMap)
        let depthHeight = CVPixelBufferGetHeight(depthMap)
        
        guard let depthData = CVPixelBufferGetBaseAddress(depthMap)?.assumingMemoryBound(to: Float32.self),
              let confidenceData = CVPixelBufferGetBaseAddress(confidenceMap)?.assumingMemoryBound(to: UInt8.self) else {
            return PointCloudData(points: [], confidence: [])
        }
        
        let intrinsics = camera.intrinsics
        let transform = camera.transform
        
        for y in stride(from: 0, to: depthHeight, by: 4) {
            for x in stride(from: 0, to: depthWidth, by: 4) {
                let pixelIndex = y * depthWidth + x
                let depth = depthData[pixelIndex]
                let confidence = Float(confidenceData[pixelIndex]) / 255.0
                
                guard depth > 0.1 && depth < 5.0 && confidence > 0.3 else { continue }
                
                let cameraPoint = simd_float3(
                    (Float(x) - intrinsics.columns.2.x) * depth / intrinsics.columns.0.x,
                    (Float(y) - intrinsics.columns.2.y) * depth / intrinsics.columns.1.y,
                    -depth
                )
                
                let worldPoint = transform * simd_float4(cameraPoint, 1.0)
                points.append(simd_float3(worldPoint.x, worldPoint.y, worldPoint.z))
                confidences.append(confidence)
            }
        }
        
        return PointCloudData(points: points, confidence: confidences)
    }
    
    private func updateScanQuality(_ pointCloud: PointCloudData) {
        let avgConfidence = pointCloud.confidence.reduce(0, +) / Float(pointCloud.confidence.count)
        let pointCount = pointCloud.points.count
        
        if avgConfidence > 0.85 && pointCount > 1000 {
            scanQuality = .excellent
        } else if avgConfidence > 0.70 && pointCount > 500 {
            scanQuality = .good
        } else if avgConfidence > 0.50 && pointCount > 200 {
            scanQuality = .fair
        } else {
            scanQuality = .poor
        }
    }
    
    private func updateScanProgress() {
        guard let startTime = scanStartTime else { return }
        let elapsed = Date().timeIntervalSince(startTime)
        scanProgress = min(Float(elapsed / 10.0), 1.0)
    }
    
    private func extractBodyMeasurements(from pointClouds: [PointCloudData]) -> BodyMeasurements {
        let allPoints = pointClouds.flatMap { $0.points }
        let allConfidences = pointClouds.flatMap { $0.confidence }
        
        let keypoints = detectBodyKeypoints(from: allPoints, confidences: allConfidences)
        
        let height = calculateHeight(keypoints: keypoints)
        let chest = calculateCircumference(around: keypoints.chest, in: allPoints, radius: 0.25)
        let waist = calculateCircumference(around: keypoints.waist, in: allPoints, radius: 0.20)
        let hips = calculateCircumference(around: keypoints.hips, in: allPoints, radius: 0.25)
        let shoulderWidth = calculateDistance(from: keypoints.leftShoulder, to: keypoints.rightShoulder)
        let armLength = calculateDistance(from: keypoints.leftShoulder, to: keypoints.leftWrist)
        let legLength = calculateDistance(from: keypoints.hips, to: keypoints.leftAnkle)
        
        return BodyMeasurements(
            height: Double(height * 100),
            chest: Double(chest * 100),
            waist: Double(waist * 100),
            hips: Double(hips * 100),
            shoulderWidth: Double(shoulderWidth * 100),
            armLength: Double(armLength * 100),
            legLength: Double(legLength * 100)
        )
    }
    
    private func detectBodyKeypoints(from points: [simd_float3], confidences: [Float]) -> BodyKeypoints {
        let filteredPoints = points.enumerated().compactMap { index, point in
            confidences[index] > 0.5 ? point : nil
        }
        
        let sortedByHeight = filteredPoints.sorted { $0.y > $1.y }
        
        guard sortedByHeight.count > 100 else {
            return createDefaultKeypoints()
        }
        
        let head = sortedByHeight.first ?? simd_float3(0, 0, 0)
        let feet = sortedByHeight.last ?? simd_float3(0, 0, 0)
        
        let bodyHeight = head.y - feet.y
        let neckY = head.y - bodyHeight * 0.1
        let shoulderY = head.y - bodyHeight * 0.15
        let chestY = head.y - bodyHeight * 0.25
        let waistY = head.y - bodyHeight * 0.45
        let hipsY = head.y - bodyHeight * 0.55
        let kneeY = head.y - bodyHeight * 0.8
        
        let neck = findClosestPoint(to: simd_float3(head.x, neckY, head.z), in: filteredPoints)
        let chest = findClosestPoint(to: simd_float3(head.x, chestY, head.z), in: filteredPoints)
        let waist = findClosestPoint(to: simd_float3(head.x, waistY, head.z), in: filteredPoints)
        let hips = findClosestPoint(to: simd_float3(head.x, hipsY, head.z), in: filteredPoints)
        
        let leftShoulder = findClosestPoint(to: simd_float3(head.x - 0.2, shoulderY, head.z), in: filteredPoints)
        let rightShoulder = findClosestPoint(to: simd_float3(head.x + 0.2, shoulderY, head.z), in: filteredPoints)
        
        let leftElbow = findClosestPoint(to: simd_float3(head.x - 0.25, chestY, head.z), in: filteredPoints)
        let rightElbow = findClosestPoint(to: simd_float3(head.x + 0.25, chestY, head.z), in: filteredPoints)
        
        let leftWrist = findClosestPoint(to: simd_float3(head.x - 0.3, waistY, head.z), in: filteredPoints)
        let rightWrist = findClosestPoint(to: simd_float3(head.x + 0.3, waistY, head.z), in: filteredPoints)
        
        let leftKnee = findClosestPoint(to: simd_float3(head.x - 0.1, kneeY, head.z), in: filteredPoints)
        let rightKnee = findClosestPoint(to: simd_float3(head.x + 0.1, kneeY, head.z), in: filteredPoints)
        
        let leftAnkle = findClosestPoint(to: simd_float3(head.x - 0.1, feet.y + bodyHeight * 0.05, head.z), in: filteredPoints)
        let rightAnkle = findClosestPoint(to: simd_float3(head.x + 0.1, feet.y + bodyHeight * 0.05, head.z), in: filteredPoints)
        
        return BodyKeypoints(
            head: head,
            neck: neck,
            leftShoulder: leftShoulder,
            rightShoulder: rightShoulder,
            leftElbow: leftElbow,
            rightElbow: rightElbow,
            leftWrist: leftWrist,
            rightWrist: rightWrist,
            chest: chest,
            waist: waist,
            hips: hips,
            leftKnee: leftKnee,
            rightKnee: rightKnee,
            leftAnkle: leftAnkle,
            rightAnkle: rightAnkle,
            feet: feet
        )
    }
    
    private func findClosestPoint(to target: simd_float3, in points: [simd_float3]) -> simd_float3 {
        guard !points.isEmpty else { return target }
        
        return points.min { point1, point2 in
            simd_distance(point1, target) < simd_distance(point2, target)
        } ?? target
    }
    
    private func createDefaultKeypoints() -> BodyKeypoints {
        let center = simd_float3(0, 0, 0)
        return BodyKeypoints(
            head: center,
            neck: center,
            leftShoulder: center,
            rightShoulder: center,
            leftElbow: center,
            rightElbow: center,
            leftWrist: center,
            rightWrist: center,
            chest: center,
            waist: center,
            hips: center,
            leftKnee: center,
            rightKnee: center,
            leftAnkle: center,
            rightAnkle: center,
            feet: center
        )
    }
    
    private func calculateHeight(keypoints: BodyKeypoints) -> Float {
        return simd_distance(keypoints.head, keypoints.feet)
    }
    
    private func calculateDistance(from point1: simd_float3, to point2: simd_float3) -> Float {
        return simd_distance(point1, point2)
    }
    
    private func calculateCircumference(around center: simd_float3, in points: [simd_float3], radius: Float) -> Float {
        let nearbyPoints = points.filter { point in
            let horizontalDistance = sqrt(pow(point.x - center.x, 2) + pow(point.z - center.z, 2))
            let verticalDistance = abs(point.y - center.y)
            return horizontalDistance < radius && verticalDistance < 0.1
        }
        
        guard nearbyPoints.count > 10 else {
            return radius * 2.0 * Float.pi
        }
        
        let angles = nearbyPoints.map { point in
            atan2(point.z - center.z, point.x - center.x)
        }.sorted()
        
        var circumference: Float = 0.0
        for i in 0..<angles.count {
            let nextIndex = (i + 1) % angles.count
            let angleDiff = nextIndex == 0 ? (2 * Float.pi + angles[nextIndex] - angles[i]) : (angles[nextIndex] - angles[i])
            circumference += angleDiff * radius
        }
        
        return circumference
    }
}