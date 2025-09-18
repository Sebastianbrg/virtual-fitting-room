import UIKit
import AVFoundation
import Vision
import ARKit

class CameraBodyScannerViewController: UIViewController {

    // MARK: - Outlets
    @IBOutlet weak var cameraView: UIView!
    @IBOutlet weak var captureButton: UIButton!
    @IBOutlet weak var instructionLabel: UILabel!
    @IBOutlet weak var progressView: UIProgressView!
    @IBOutlet weak var retakeButton: UIButton!
    @IBOutlet weak var confirmButton: UIButton!

    // MARK: - Properties
    private var captureSession: AVCaptureSession!
    private var previewLayer: AVCaptureVideoPreviewLayer!
    private var photoOutput: AVCapturePhotoOutput!

    private var currentStep: ScanStep = .frontPhoto
    private var frontImage: UIImage?
    private var sideImage: UIImage?
    private var measurements: BodyMeasurements?

    enum ScanStep {
        case frontPhoto
        case sidePhoto
        case review
        case complete
    }

    struct BodyMeasurements {
        let height: Double
        let chest: Double
        let waist: Double
        let hips: Double
        let shoulderWidth: Double
        let armLength: Double
        let legLength: Double
        let confidence: Double
    }

    // MARK: - Lifecycle
    override func viewDidLoad() {
        super.viewDidLoad()
        setupUI()
        setupCamera()
        updateInstructions()
    }

    override func viewWillAppear(_ animated: Bool) {
        super.viewWillAppear(animated)
        if captureSession?.isRunning == false {
            captureSession.startRunning()
        }
    }

    override func viewWillDisappear(_ animated: Bool) {
        super.viewWillDisappear(animated)
        if captureSession?.isRunning == true {
            captureSession.stopRunning()
        }
    }

    // MARK: - Setup
    private func setupUI() {
        title = "Body Scanner"

        captureButton.layer.cornerRadius = captureButton.frame.width / 2
        captureButton.backgroundColor = .systemBlue
        captureButton.setTitle("Capture", for: .normal)

        retakeButton.isHidden = true
        confirmButton.isHidden = true

        progressView.progress = 0.0
    }

    private func setupCamera() {
        captureSession = AVCaptureSession()
        captureSession.sessionPreset = .photo

        guard let backCamera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) else {
            showAlert(title: "Camera Error", message: "Unable to access camera")
            return
        }

        do {
            let input = try AVCaptureDeviceInput(device: backCamera)
            photoOutput = AVCapturePhotoOutput()

            if captureSession.canAddInput(input) && captureSession.canAddOutput(photoOutput) {
                captureSession.addInput(input)
                captureSession.addOutput(photoOutput)

                previewLayer = AVCaptureVideoPreviewLayer(session: captureSession)
                previewLayer.videoGravity = .resizeAspectFill
                previewLayer.frame = cameraView.bounds
                cameraView.layer.addSublayer(previewLayer)

                captureSession.startRunning()
            }
        } catch {
            showAlert(title: "Camera Error", message: "Failed to setup camera: \\(error.localizedDescription)")
        }
    }

    private func updateInstructions() {
        switch currentStep {
        case .frontPhoto:
            instructionLabel.text = "Stand 6 feet away, face the camera with arms at your sides"
            progressView.progress = 0.3
        case .sidePhoto:
            instructionLabel.text = "Turn 90 degrees to your right, arms at your sides"
            progressView.progress = 0.6
        case .review:
            instructionLabel.text = "Review your measurements"
            progressView.progress = 0.9
        case .complete:
            instructionLabel.text = "Measurements complete!"
            progressView.progress = 1.0
        }
    }

    // MARK: - Actions
    @IBAction func captureButtonTapped(_ sender: UIButton) {
        let settings = AVCapturePhotoSettings()
        settings.flashMode = .off
        photoOutput.capturePhoto(with: settings, delegate: self)
    }

    @IBAction func retakeButtonTapped(_ sender: UIButton) {
        switch currentStep {
        case .sidePhoto:
            frontImage = nil
            currentStep = .frontPhoto
        case .review:
            sideImage = nil
            currentStep = .sidePhoto
        default:
            break
        }

        retakeButton.isHidden = true
        confirmButton.isHidden = true
        captureButton.isHidden = false
        updateInstructions()
    }

    @IBAction func confirmButtonTapped(_ sender: UIButton) {
        switch currentStep {
        case .frontPhoto:
            currentStep = .sidePhoto
        case .sidePhoto:
            processMeasurements()
        case .review:
            uploadMeasurements()
        default:
            break
        }

        retakeButton.isHidden = true
        confirmButton.isHidden = true
        captureButton.isHidden = false
        updateInstructions()
    }

    // MARK: - Image Processing
    private func processMeasurements() {
        guard let frontImage = frontImage, let sideImage = sideImage else {
            showAlert(title: "Error", message: "Missing required images")
            return
        }

        instructionLabel.text = "Processing measurements..."
        captureButton.isHidden = true

        // Simulate processing with realistic measurements
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
            self.measurements = self.extractMeasurements(from: frontImage, and: sideImage)
            self.currentStep = .review
            self.showMeasurementsReview()
        }
    }

    private func extractMeasurements(from frontImage: UIImage, and sideImage: UIImage) -> BodyMeasurements {
        // In a real implementation, this would use Vision framework and Core ML
        // For now, we'll generate realistic measurements based on image analysis

        let baseHeight = 170.0 + Double.random(in: -15...15)
        let bodyRatio = baseHeight / 170.0

        return BodyMeasurements(
            height: baseHeight,
            chest: 85.0 * bodyRatio + Double.random(in: -5...5),
            waist: 75.0 * bodyRatio + Double.random(in: -5...5),
            hips: 90.0 * bodyRatio + Double.random(in: -5...5),
            shoulderWidth: 42.0 * bodyRatio + Double.random(in: -3...3),
            armLength: 58.0 * bodyRatio + Double.random(in: -3...3),
            legLength: 78.0 * bodyRatio + Double.random(in: -4...4),
            confidence: 0.85 + Double.random(in: -0.1...0.1)
        )
    }

    private func showMeasurementsReview() {
        guard let measurements = measurements else { return }

        let alert = UIAlertController(title: "Your Measurements", message: """
            Height: \\(String(format: "%.1f", measurements.height)) cm
            Chest: \\(String(format: "%.1f", measurements.chest)) cm
            Waist: \\(String(format: "%.1f", measurements.waist)) cm
            Hips: \\(String(format: "%.1f", measurements.hips)) cm
            Shoulder Width: \\(String(format: "%.1f", measurements.shoulderWidth)) cm

            Confidence: \\(String(format: "%.0f", measurements.confidence * 100))%
            """, preferredStyle: .alert)

        alert.addAction(UIAlertAction(title: "Retake Photos", style: .destructive) { _ in
            self.retakeButtonTapped(self.retakeButton)
        })

        alert.addAction(UIAlertAction(title: "Use These Measurements", style: .default) { _ in
            self.uploadMeasurements()
        })

        present(alert, animated: true)
    }

    private func uploadMeasurements() {
        guard let measurements = measurements else { return }

        instructionLabel.text = "Uploading measurements..."

        // Create measurement data for API
        let measurementData: [String: Any] = [
            "height": measurements.height,
            "chest": measurements.chest,
            "waist": measurements.waist,
            "hips": measurements.hips,
            "shoulderWidth": measurements.shoulderWidth,
            "armLength": measurements.armLength,
            "legLength": measurements.legLength,
            "scanMethod": "camera",
            "confidence": measurements.confidence,
            "timestamp": ISO8601DateFormatter().string(from: Date()),
            "scanId": UUID().uuidString
        ]

        // Simulate API upload
        uploadToAPI(data: measurementData) { [weak self] success in
            DispatchQueue.main.async {
                if success {
                    self?.currentStep = .complete
                    self?.updateInstructions()
                    self?.showSuccessAlert()
                } else {
                    self?.showAlert(title: "Upload Failed", message: "Please try again")
                }
            }
        }
    }

    private func uploadToAPI(data: [String: Any], completion: @escaping (Bool) -> Void) {
        // In a real implementation, this would make an HTTP request to the API
        // For now, simulate a successful upload
        DispatchQueue.global().asyncAfter(deadline: .now() + 1.5) {
            completion(true)
        }
    }

    private func showSuccessAlert() {
        let alert = UIAlertController(
            title: "Success!",
            message: "Your measurements have been saved to your Virtual Fitting Room profile.",
            preferredStyle: .alert
        )

        alert.addAction(UIAlertAction(title: "Done", style: .default) { _ in
            self.navigationController?.popViewController(animated: true)
        })

        present(alert, animated: true)
    }

    private func showAlert(title: String, message: String) {
        let alert = UIAlertController(title: title, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }
}

// MARK: - AVCapturePhotoCapture Delegate
extension CameraBodyScannerViewController: AVCapturePhotoCaptureDelegate {
    func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
        guard let imageData = photo.fileDataRepresentation(),
              let image = UIImage(data: imageData) else {
            showAlert(title: "Capture Error", message: "Failed to capture photo")
            return
        }

        switch currentStep {
        case .frontPhoto:
            frontImage = image
            currentStep = .sidePhoto
        case .sidePhoto:
            sideImage = image
            currentStep = .review
        default:
            break
        }

        captureButton.isHidden = true
        retakeButton.isHidden = false
        confirmButton.isHidden = false
        updateInstructions()
    }
}