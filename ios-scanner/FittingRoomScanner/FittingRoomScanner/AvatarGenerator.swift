import Foundation
import simd
import ModelIO
import SceneKit

class AvatarGenerator {
    
    struct AvatarParameters {
        let height: Float
        let chestCircumference: Float
        let waistCircumference: Float
        let hipCircumference: Float
        let shoulderWidth: Float
        let armLength: Float
        let legLength: Float
        
        init(from measurements: BodyMeasurements) {
            self.height = Float(measurements.height / 100.0)
            self.chestCircumference = Float(measurements.chest / 100.0)
            self.waistCircumference = Float(measurements.waist / 100.0)
            self.hipCircumference = Float(measurements.hips / 100.0)
            self.shoulderWidth = Float(measurements.shoulderWidth / 100.0)
            self.armLength = Float(measurements.armLength / 100.0)
            self.legLength = Float(measurements.legLength / 100.0)
        }
    }
    
    func generateAvatar(from measurements: BodyMeasurements) -> AvatarModel {
        let parameters = AvatarParameters(from: measurements)
        let vertices = generateVertices(for: parameters)
        let indices = generateIndices()
        let uvCoordinates = generateUVCoordinates()
        
        return AvatarModel(
            vertices: vertices,
            indices: indices,
            uvCoordinates: uvCoordinates,
            measurements: measurements
        )
    }
    
    func exportToBlenderFormat(avatar: AvatarModel) -> BlenderExportData {
        let objContent = generateOBJContent(avatar: avatar)
        let pythonScript = generateBlenderScript(avatar: avatar)
        
        return BlenderExportData(
            objContent: objContent,
            pythonScript: pythonScript,
            measurements: avatar.measurements
        )
    }
    
    private func generateVertices(for parameters: AvatarParameters) -> [simd_float3] {
        var vertices: [simd_float3] = []
        
        let headRadius = parameters.height * 0.08
        let neckHeight = parameters.height * 0.1
        let torsoHeight = parameters.height * 0.4
        let legHeight = parameters.legLength > 0 ? parameters.legLength : parameters.height * 0.45
        
        let chestRadius = parameters.chestCircumference / (2 * Float.pi)
        let waistRadius = parameters.waistCircumference / (2 * Float.pi)
        let hipRadius = parameters.hipCircumference / (2 * Float.pi)
        
        vertices.append(contentsOf: generateHead(radius: headRadius, center: simd_float3(0, parameters.height - headRadius, 0)))
        
        vertices.append(contentsOf: generateTorso(
            chestRadius: chestRadius,
            waistRadius: waistRadius,
            height: torsoHeight,
            shoulderWidth: parameters.shoulderWidth,
            baseY: parameters.height - neckHeight - torsoHeight
        ))
        
        vertices.append(contentsOf: generateArms(
            shoulderWidth: parameters.shoulderWidth,
            armLength: parameters.armLength > 0 ? parameters.armLength : parameters.height * 0.3,
            shoulderY: parameters.height - neckHeight - torsoHeight * 0.1
        ))
        
        vertices.append(contentsOf: generateHipsAndLegs(
            hipRadius: hipRadius,
            legHeight: legHeight,
            hipY: parameters.height - neckHeight - torsoHeight
        ))
        
        return vertices
    }
    
    private func generateHead(radius: Float, center: simd_float3) -> [simd_float3] {
        var vertices: [simd_float3] = []
        let segments = 16
        let rings = 8
        
        for ring in 0...rings {
            let phi = Float.pi * Float(ring) / Float(rings)
            for segment in 0..<segments {
                let theta = 2 * Float.pi * Float(segment) / Float(segments)
                
                let x = radius * sin(phi) * cos(theta)
                let y = radius * cos(phi)
                let z = radius * sin(phi) * sin(theta)
                
                vertices.append(center + simd_float3(x, y, z))
            }
        }
        
        return vertices
    }
    
    private func generateTorso(chestRadius: Float, waistRadius: Float, height: Float, shoulderWidth: Float, baseY: Float) -> [simd_float3] {
        var vertices: [simd_float3] = []
        let segments = 16
        let heightSegments = 8
        
        for heightIndex in 0...heightSegments {
            let t = Float(heightIndex) / Float(heightSegments)
            let y = baseY + height * t
            
            let radius = lerp(waistRadius, chestRadius, t)
            
            for segment in 0..<segments {
                let theta = 2 * Float.pi * Float(segment) / Float(segments)
                let x = radius * cos(theta)
                let z = radius * sin(theta)
                
                vertices.append(simd_float3(x, y, z))
            }
        }
        
        return vertices
    }
    
    private func generateArms(shoulderWidth: Float, armLength: Float, shoulderY: Float) -> [simd_float3] {
        var vertices: [simd_float3] = []
        let armRadius: Float = 0.04
        let segments = 8
        let lengthSegments = 10
        
        for side in [-1, 1] {
            let shoulderX = Float(side) * shoulderWidth * 0.5
            
            for lengthIndex in 0...lengthSegments {
                let t = Float(lengthIndex) / Float(lengthSegments)
                let armY = shoulderY - armLength * t * 0.7
                let armX = shoulderX + Float(side) * armLength * t * 0.3
                
                for segment in 0..<segments {
                    let theta = 2 * Float.pi * Float(segment) / Float(segments)
                    let offsetX = armRadius * cos(theta) * 0.7
                    let offsetZ = armRadius * sin(theta)
                    
                    vertices.append(simd_float3(armX + offsetX, armY, offsetZ))
                }
            }
        }
        
        return vertices
    }
    
    private func generateHipsAndLegs(hipRadius: Float, legHeight: Float, hipY: Float) -> [simd_float3] {
        var vertices: [simd_float3] = []
        let legRadius: Float = 0.06
        let segments = 8
        let lengthSegments = 12
        
        let hipSegments = 16
        for segment in 0..<hipSegments {
            let theta = 2 * Float.pi * Float(segment) / Float(hipSegments)
            let x = hipRadius * cos(theta)
            let z = hipRadius * sin(theta)
            vertices.append(simd_float3(x, hipY, z))
        }
        
        for side in [-1, 1] {
            let legX = Float(side) * hipRadius * 0.3
            
            for lengthIndex in 0...lengthSegments {
                let t = Float(lengthIndex) / Float(lengthSegments)
                let legY = hipY - legHeight * t
                
                for segment in 0..<segments {
                    let theta = 2 * Float.pi * Float(segment) / Float(segments)
                    let offsetX = legRadius * cos(theta)
                    let offsetZ = legRadius * sin(theta)
                    
                    vertices.append(simd_float3(legX + offsetX, legY, offsetZ))
                }
            }
        }
        
        return vertices
    }
    
    private func generateIndices() -> [UInt32] {
        return []
    }
    
    private func generateUVCoordinates() -> [simd_float2] {
        return []
    }
    
    private func generateOBJContent(avatar: AvatarModel) -> String {
        var objContent = "# Avatar OBJ File\n"
        objContent += "# Generated from LiDAR body scan\n\n"
        
        for vertex in avatar.vertices {
            objContent += "v \(vertex.x) \(vertex.y) \(vertex.z)\n"
        }
        
        objContent += "\n"
        
        for uv in avatar.uvCoordinates {
            objContent += "vt \(uv.x) \(uv.y)\n"
        }
        
        objContent += "\n"
        
        return objContent
    }
    
    private func generateBlenderScript(avatar: AvatarModel) -> String {
        let script = """
        import bpy
        import bmesh
        from mathutils import Vector
        
        # Clear existing mesh objects
        bpy.ops.object.select_all(action='SELECT')
        bpy.ops.object.delete(use_global=False)
        
        # Create new mesh
        mesh = bpy.data.meshes.new("Avatar")
        obj = bpy.data.objects.new("Avatar", mesh)
        
        # Link object to scene
        bpy.context.collection.objects.link(obj)
        
        # Create bmesh instance
        bm = bmesh.new()
        
        # Add vertices
        vertices = [
        \(avatar.vertices.map { "    (\($0.x), \($0.y), \($0.z))" }.joined(separator: ",\n"))
        ]
        
        for vertex_co in vertices:
            bm.verts.new(vertex_co)
        
        # Apply measurements as custom properties
        obj["height"] = \(avatar.measurements.height)
        obj["chest"] = \(avatar.measurements.chest)
        obj["waist"] = \(avatar.measurements.waist)
        obj["hips"] = \(avatar.measurements.hips)
        obj["shoulder_width"] = \(avatar.measurements.shoulderWidth)
        obj["arm_length"] = \(avatar.measurements.armLength)
        obj["leg_length"] = \(avatar.measurements.legLength)
        
        # Update mesh
        bm.to_mesh(mesh)
        bm.free()
        
        # Add subdivision surface modifier for smoothness
        modifier = obj.modifiers.new(name="Subdivision", type='SUBSURF')
        modifier.levels = 2
        
        # Add material
        material = bpy.data.materials.new(name="Avatar_Material")
        material.use_nodes = True
        obj.data.materials.append(material)
        
        # Set up basic material nodes
        nodes = material.node_tree.nodes
        bsdf = nodes["Principled BSDF"]
        bsdf.inputs[0].default_value = (0.8, 0.7, 0.6, 1.0)  # Skin color
        bsdf.inputs[7].default_value = 0.3  # Roughness
        bsdf.inputs[15].default_value = 1.4  # IOR for skin
        
        print("Avatar generated successfully with measurements:")
        print(f"Height: {obj['height']} cm")
        print(f"Chest: {obj['chest']} cm")
        print(f"Waist: {obj['waist']} cm")
        print(f"Hips: {obj['hips']} cm")
        """
        
        return script
    }
    
    private func lerp(_ a: Float, _ b: Float, _ t: Float) -> Float {
        return a + (b - a) * t
    }
}

struct AvatarModel {
    let vertices: [simd_float3]
    let indices: [UInt32]
    let uvCoordinates: [simd_float2]
    let measurements: BodyMeasurements
}

struct BlenderExportData {
    let objContent: String
    let pythonScript: String
    let measurements: BodyMeasurements
    
    func saveToFiles(directory: URL) throws {
        let objURL = directory.appendingPathComponent("avatar.obj")
        let scriptURL = directory.appendingPathComponent("generate_avatar.py")
        let measurementsURL = directory.appendingPathComponent("measurements.json")
        
        try objContent.write(to: objURL, atomically: true, encoding: .utf8)
        try pythonScript.write(to: scriptURL, atomically: true, encoding: .utf8)
        
        let encoder = JSONEncoder()
        encoder.outputFormatting = .prettyPrinted
        let measurementsData = try encoder.encode(measurements)
        try measurementsData.write(to: measurementsURL)
    }
}