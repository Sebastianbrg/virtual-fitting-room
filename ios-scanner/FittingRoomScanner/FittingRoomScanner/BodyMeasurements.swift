import Foundation
import simd

struct BodyMeasurements: Codable {
    let height: Double
    let chest: Double
    let waist: Double
    let hips: Double
    let shoulderWidth: Double
    let armLength: Double
    let legLength: Double
    let timestamp: Date
    let scanId: UUID
    
    init(height: Double, chest: Double, waist: Double, hips: Double, shoulderWidth: Double = 0, armLength: Double = 0, legLength: Double = 0) {
        self.height = height
        self.chest = chest
        self.waist = waist
        self.hips = hips
        self.shoulderWidth = shoulderWidth
        self.armLength = armLength
        self.legLength = legLength
        self.timestamp = Date()
        self.scanId = UUID()
    }
}

struct BodyKeypoints {
    let head: simd_float3
    let neck: simd_float3
    let leftShoulder: simd_float3
    let rightShoulder: simd_float3
    let leftElbow: simd_float3
    let rightElbow: simd_float3
    let leftWrist: simd_float3
    let rightWrist: simd_float3
    let chest: simd_float3
    let waist: simd_float3
    let hips: simd_float3
    let leftKnee: simd_float3
    let rightKnee: simd_float3
    let leftAnkle: simd_float3
    let rightAnkle: simd_float3
    let feet: simd_float3
}

struct PointCloudData {
    let points: [simd_float3]
    let confidence: [Float]
    let timestamp: Date
    
    init(points: [simd_float3], confidence: [Float]) {
        self.points = points
        self.confidence = confidence
        self.timestamp = Date()
    }
}

enum ScanQuality {
    case excellent
    case good
    case fair
    case poor
    
    var description: String {
        switch self {
        case .excellent:
            return "Excellent scan quality"
        case .good:
            return "Good scan quality"
        case .fair:
            return "Fair scan quality - consider rescanning"
        case .poor:
            return "Poor scan quality - please rescan"
        }
    }
    
    var confidenceThreshold: Float {
        switch self {
        case .excellent:
            return 0.95
        case .good:
            return 0.80
        case .fair:
            return 0.60
        case .poor:
            return 0.40
        }
    }
}