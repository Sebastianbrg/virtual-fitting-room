import SwiftUI
import ARKit

struct ContentView: View {
    @StateObject private var scannerManager = LiDARScannerManager()
    @State private var showingScanner = false
    @State private var scanResults: BodyMeasurements?
    
    var body: some View {
        NavigationView {
            VStack(spacing: 30) {
                Image(systemName: "camera.viewfinder")
                    .font(.system(size: 80))
                    .foregroundColor(.blue)
                
                Text("Virtual Fitting Room")
                    .font(.largeTitle)
                    .fontWeight(.bold)
                
                Text("Create your personal 3D avatar using LiDAR scanning for accurate clothing fit")
                    .font(.body)
                    .foregroundColor(.secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal)
                
                if ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) {
                    Button(action: {
                        showingScanner = true
                    }) {
                        Label("Start Body Scan", systemImage: "lidar")
                            .font(.headline)
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .frame(height: 50)
                            .background(Color.blue)
                            .cornerRadius(10)
                    }
                    .padding(.horizontal)
                } else {
                    Text("LiDAR not available on this device")
                        .foregroundColor(.red)
                        .font(.subheadline)
                }
                
                if let measurements = scanResults {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Last Scan Results:")
                            .font(.headline)
                        
                        MeasurementRow(label: "Height", value: measurements.height, unit: "cm")
                        MeasurementRow(label: "Chest", value: measurements.chest, unit: "cm")
                        MeasurementRow(label: "Waist", value: measurements.waist, unit: "cm")
                        MeasurementRow(label: "Hips", value: measurements.hips, unit: "cm")
                    }
                    .padding()
                    .background(Color(.systemGray6))
                    .cornerRadius(10)
                    .padding(.horizontal)
                }
                
                Spacer()
            }
            .navigationTitle("Fitting Room")
            .sheet(isPresented: $showingScanner) {
                BodyScannerView(measurements: $scanResults)
            }
        }
    }
}

struct MeasurementRow: View {
    let label: String
    let value: Double
    let unit: String
    
    var body: some View {
        HStack {
            Text(label)
                .fontWeight(.medium)
            Spacer()
            Text("\(value, specifier: "%.1f") \(unit)")
                .foregroundColor(.secondary)
        }
    }
}

struct ContentView_Previews: PreviewProvider {
    static var previews: some View {
        ContentView()
    }
}