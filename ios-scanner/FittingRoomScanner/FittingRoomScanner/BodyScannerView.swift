import SwiftUI
import ARKit
import RealityKit

struct BodyScannerView: UIViewRepresentable {
    @Binding var measurements: BodyMeasurements?
    @Environment(\.presentationMode) var presentationMode
    @StateObject private var scannerManager = LiDARScannerManager()
    
    func makeUIView(context: Context) -> ARView {
        let arView = ARView(frame: .zero)
        
        arView.session.delegate = scannerManager
        
        let configuration = ARWorldTrackingConfiguration()
        configuration.frameSemantics = [.sceneDepth, .smoothedSceneDepth]
        configuration.sceneReconstruction = .mesh
        
        arView.session.run(configuration)
        
        context.coordinator.setupUI(in: arView)
        
        return arView
    }
    
    func updateUIView(_ uiView: ARView, context: Context) {
        context.coordinator.updateUI(scannerManager: scannerManager)
    }
    
    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }
    
    class Coordinator: NSObject {
        let parent: BodyScannerView
        private var overlayView: UIView?
        private var instructionLabel: UILabel?
        private var progressView: UIProgressView?
        private var qualityLabel: UILabel?
        private var scanButton: UIButton?
        private var closeButton: UIButton?
        
        init(_ parent: BodyScannerView) {
            self.parent = parent
        }
        
        func setupUI(in arView: ARView) {
            let overlay = UIView()
            overlay.backgroundColor = UIColor.clear
            overlay.translatesAutoresizingMaskIntoConstraints = false
            arView.addSubview(overlay)
            
            NSLayoutConstraint.activate([
                overlay.topAnchor.constraint(equalTo: arView.topAnchor),
                overlay.leadingAnchor.constraint(equalTo: arView.leadingAnchor),
                overlay.trailingAnchor.constraint(equalTo: arView.trailingAnchor),
                overlay.bottomAnchor.constraint(equalTo: arView.bottomAnchor)
            ])
            
            self.overlayView = overlay
            
            setupInstructionLabel(in: overlay)
            setupProgressView(in: overlay)
            setupQualityLabel(in: overlay)
            setupScanButton(in: overlay, arView: arView)
            setupCloseButton(in: overlay)
        }
        
        private func setupInstructionLabel(in overlay: UIView) {
            let label = UILabel()
            label.text = "Position yourself 2-3 meters from the camera.\nStand in a T-pose for best results."
            label.textAlignment = .center
            label.textColor = .white
            label.backgroundColor = UIColor.black.withAlphaComponent(0.7)
            label.numberOfLines = 0
            label.layer.cornerRadius = 10
            label.clipsToBounds = true
            label.translatesAutoresizingMaskIntoConstraints = false
            
            overlay.addSubview(label)
            
            NSLayoutConstraint.activate([
                label.topAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.topAnchor, constant: 20),
                label.leadingAnchor.constraint(equalTo: overlay.leadingAnchor, constant: 20),
                label.trailingAnchor.constraint(equalTo: overlay.trailingAnchor, constant: -20),
                label.heightAnchor.constraint(greaterThanOrEqualToConstant: 60)
            ])
            
            self.instructionLabel = label
        }
        
        private func setupProgressView(in overlay: UIView) {
            let progress = UIProgressView(progressViewStyle: .default)
            progress.tintColor = .systemBlue
            progress.backgroundColor = UIColor.white.withAlphaComponent(0.3)
            progress.translatesAutoresizingMaskIntoConstraints = false
            
            overlay.addSubview(progress)
            
            NSLayoutConstraint.activate([
                progress.leadingAnchor.constraint(equalTo: overlay.leadingAnchor, constant: 20),
                progress.trailingAnchor.constraint(equalTo: overlay.trailingAnchor, constant: -20),
                progress.bottomAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.bottomAnchor, constant: -120),
                progress.heightAnchor.constraint(equalToConstant: 4)
            ])
            
            self.progressView = progress
        }
        
        private func setupQualityLabel(in overlay: UIView) {
            let label = UILabel()
            label.text = "Scan Quality: Poor"
            label.textAlignment = .center
            label.textColor = .white
            label.backgroundColor = UIColor.red.withAlphaComponent(0.8)
            label.layer.cornerRadius = 8
            label.clipsToBounds = true
            label.translatesAutoresizingMaskIntoConstraints = false
            
            overlay.addSubview(label)
            
            NSLayoutConstraint.activate([
                label.bottomAnchor.constraint(equalTo: progressView?.topAnchor ?? overlay.bottomAnchor, constant: -10),
                label.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
                label.widthAnchor.constraint(equalToConstant: 200),
                label.heightAnchor.constraint(equalToConstant: 30)
            ])
            
            self.qualityLabel = label
        }
        
        private func setupScanButton(in overlay: UIView, arView: ARView) {
            let button = UIButton(type: .system)
            button.setTitle("Start Scan", for: .normal)
            button.setTitleColor(.white, for: .normal)
            button.backgroundColor = .systemBlue
            button.layer.cornerRadius = 25
            button.titleLabel?.font = UIFont.boldSystemFont(ofSize: 18)
            button.translatesAutoresizingMaskIntoConstraints = false
            
            button.addAction(UIAction { _ in
                self.toggleScanning(arView: arView)
            }, for: .touchUpInside)
            
            overlay.addSubview(button)
            
            NSLayoutConstraint.activate([
                button.bottomAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.bottomAnchor, constant: -20),
                button.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
                button.widthAnchor.constraint(equalToConstant: 120),
                button.heightAnchor.constraint(equalToConstant: 50)
            ])
            
            self.scanButton = button
        }
        
        private func setupCloseButton(in overlay: UIView) {
            let button = UIButton(type: .system)
            button.setTitle("✕", for: .normal)
            button.setTitleColor(.white, for: .normal)
            button.backgroundColor = UIColor.black.withAlphaComponent(0.6)
            button.layer.cornerRadius = 20
            button.titleLabel?.font = UIFont.systemFont(ofSize: 20, weight: .bold)
            button.translatesAutoresizingMaskIntoConstraints = false
            
            button.addAction(UIAction { _ in
                self.parent.presentationMode.wrappedValue.dismiss()
            }, for: .touchUpInside)
            
            overlay.addSubview(button)
            
            NSLayoutConstraint.activate([
                button.topAnchor.constraint(equalTo: overlay.safeAreaLayoutGuide.topAnchor, constant: 20),
                button.trailingAnchor.constraint(equalTo: overlay.trailingAnchor, constant: -20),
                button.widthAnchor.constraint(equalToConstant: 40),
                button.heightAnchor.constraint(equalToConstant: 40)
            ])
            
            self.closeButton = button
        }
        
        private func toggleScanning(arView: ARView) {
            if parent.scannerManager.isScanning {
                parent.scannerManager.stopScanning()
                
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
                    if let measurements = self.parent.scannerManager.processScanData() {
                        self.parent.measurements = measurements
                        self.parent.presentationMode.wrappedValue.dismiss()
                    }
                }
            } else {
                parent.scannerManager.startScanning(session: arView.session)
            }
        }
        
        func updateUI(scannerManager: LiDARScannerManager) {
            DispatchQueue.main.async {
                if scannerManager.isScanning {
                    self.scanButton?.setTitle("Stop Scan", for: .normal)
                    self.scanButton?.backgroundColor = .systemRed
                } else {
                    self.scanButton?.setTitle("Start Scan", for: .normal)
                    self.scanButton?.backgroundColor = .systemBlue
                }
                
                self.progressView?.progress = scannerManager.scanProgress
                
                let qualityText = "Scan Quality: \(scannerManager.scanQuality.description)"
                self.qualityLabel?.text = qualityText
                
                switch scannerManager.scanQuality {
                case .excellent:
                    self.qualityLabel?.backgroundColor = UIColor.systemGreen.withAlphaComponent(0.8)
                case .good:
                    self.qualityLabel?.backgroundColor = UIColor.systemYellow.withAlphaComponent(0.8)
                case .fair:
                    self.qualityLabel?.backgroundColor = UIColor.systemOrange.withAlphaComponent(0.8)
                case .poor:
                    self.qualityLabel?.backgroundColor = UIColor.systemRed.withAlphaComponent(0.8)
                }
                
                self.instructionLabel?.text = scannerManager.statusMessage
            }
        }
    }
}

struct BodyScannerView_Previews: PreviewProvider {
    static var previews: some View {
        BodyScannerView(measurements: .constant(nil))
    }
}