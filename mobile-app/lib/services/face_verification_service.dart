import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:camera/camera.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';
import 'package:hive/hive.dart';
import 'package:image/image.dart' as img;
import 'package:tflite_flutter/tflite_flutter.dart';

/// On-device face verification service.
///
/// Pipeline:
///   1. ML Kit detects face & checks liveness (blink).
///   2. TFLite MobileFaceNet generates a 192-d embedding.
///   3. Euclidean distance compares live vs stored embedding.
class FaceVerificationService {
  static final FaceVerificationService _instance =
      FaceVerificationService._internal();
  factory FaceVerificationService() => _instance;
  FaceVerificationService._internal();

  // ─── Configuration ─────────────────────────────────────────
  static const double _matchThreshold = 0.85;
  static const int _inputSize = 112;
  static const int _embeddingSize = 192;
  static const String _hiveBoxName = 'face_embeddings';
  static const String _hiveKey = 'reference_embedding';

  // ─── State ─────────────────────────────────────────────────
  Interpreter? _interpreter;
  FaceDetector? _faceDetector;
  bool _isInitialized = false;

  bool get isInitialized => _isInitialized;

  // ─── Initialization ────────────────────────────────────────

  Future<void> initialize() async {
    if (_isInitialized) return;

    // Load TFLite model
    _interpreter = await Interpreter.fromAsset('assets/models/mobile_face_net.tflite');

    // Configure ML Kit face detector
    _faceDetector = FaceDetector(
      options: FaceDetectorOptions(
        enableClassification: true, // For eye open probability (liveness)
        enableLandmarks: true,
        performanceMode: FaceDetectorMode.accurate,
        minFaceSize: 0.3,
      ),
    );

    // Ensure Hive box is open
    if (!Hive.isBoxOpen(_hiveBoxName)) {
      await Hive.openBox(_hiveBoxName);
    }

    _isInitialized = true;
  }

  // ─── Face Detection ────────────────────────────────────────

  /// Detect faces from a CameraImage. Returns list of detected faces.
  Future<List<Face>> detectFacesFromCamera(CameraImage image, CameraDescription camera) async {
    if (_faceDetector == null) await initialize();

    final inputImage = _convertCameraImage(image, camera);
    if (inputImage == null) return [];

    return await _faceDetector!.processImage(inputImage);
  }

  /// Detect faces from a file path.
  Future<List<Face>> detectFacesFromFile(String filePath) async {
    if (_faceDetector == null) await initialize();

    final inputImage = InputImage.fromFilePath(filePath);
    return await _faceDetector!.processImage(inputImage);
  }

  // ─── Liveness Detection ────────────────────────────────────

  /// Check if the user blinked (both eyes closed briefly).
  /// Returns true if at least one eye is mostly closed.
  bool checkBlink(Face face) {
    final leftEyeOpen = face.leftEyeOpenProbability ?? 1.0;
    final rightEyeOpen = face.rightEyeOpenProbability ?? 1.0;
    return leftEyeOpen < 0.3 && rightEyeOpen < 0.3;
  }

  /// Check if face is looking straight (not too tilted).
  bool isFaceStraight(Face face) {
    final headY = face.headEulerAngleY ?? 0; // Left-right rotation
    final headZ = face.headEulerAngleZ ?? 0; // Tilt
    return headY.abs() < 25 && headZ.abs() < 15;
  }

  // ─── Embedding Generation ──────────────────────────────────

  /// Generate a face embedding from a decoded image and face bounding box.
  List<double> generateEmbedding(img.Image fullImage, Face face) {
    if (_interpreter == null) throw Exception('Service not initialized');

    // Crop the face region
    final rect = face.boundingBox;
    final x = max(0, rect.left.toInt());
    final y = max(0, rect.top.toInt());
    final w = min(rect.width.toInt(), fullImage.width - x);
    final h = min(rect.height.toInt(), fullImage.height - y);

    final cropped = img.copyCrop(fullImage, x: x, y: y, width: w, height: h);
    final resized = img.copyResize(cropped, width: _inputSize, height: _inputSize);

    // Convert to normalized Float32 input [1, 112, 112, 3]
    final input = _imageToFloat32List(resized);
    final inputShape = input.reshape([1, _inputSize, _inputSize, 3]);

    // Run inference
    final output = List.filled(_embeddingSize, 0.0).reshape([1, _embeddingSize]);
    _interpreter!.run(inputShape, output);

    return List<double>.from(output[0]);
  }

  /// Generate embedding from raw image bytes (e.g., from XFile).
  Future<List<double>?> generateEmbeddingFromFile(String filePath) async {
    final bytes = await XFile(filePath).readAsBytes();
    final decoded = img.decodeImage(bytes);
    if (decoded == null) return null;

    final faces = await detectFacesFromFile(filePath);
    if (faces.isEmpty) return null;

    return generateEmbedding(decoded, faces.first);
  }

  // ─── Comparison ────────────────────────────────────────────

  /// Calculate Euclidean distance between two embeddings.
  double euclideanDistance(List<double> emb1, List<double> emb2) {
    if (emb1.length != emb2.length) {
      throw ArgumentError('Embedding dimensions must match');
    }
    double sum = 0;
    for (int i = 0; i < emb1.length; i++) {
      sum += pow(emb1[i] - emb2[i], 2);
    }
    return sqrt(sum);
  }

  /// Check if two embeddings represent the same person.
  bool isMatch(List<double> emb1, List<double> emb2) {
    return euclideanDistance(emb1, emb2) < _matchThreshold;
  }

  /// Verify a live embedding against the stored reference.
  /// Returns (isMatch, confidence/distance).
  (bool, double) verifyAgainstStored(List<double> liveEmbedding) {
    final stored = getStoredEmbedding();
    if (stored == null) {
      throw Exception('No reference face enrolled. Please enroll first.');
    }
    final distance = euclideanDistance(liveEmbedding, stored);
    return (distance < _matchThreshold, distance);
  }

  // ─── Enrollment (Hive Storage) ─────────────────────────────

  /// Save a reference embedding to Hive.
  Future<void> saveEmbedding(List<double> embedding) async {
    final box = Hive.box(_hiveBoxName);
    await box.put(_hiveKey, embedding);
  }

  /// Get the stored reference embedding.
  List<double>? getStoredEmbedding() {
    if (!Hive.isBoxOpen(_hiveBoxName)) return null;
    final box = Hive.box(_hiveBoxName);
    final stored = box.get(_hiveKey);
    if (stored == null) return null;
    return List<double>.from(stored);
  }

  /// Check if a face has been enrolled.
  bool hasEnrolledFace() {
    if (!Hive.isBoxOpen(_hiveBoxName)) return false;
    final box = Hive.box(_hiveBoxName);
    return box.containsKey(_hiveKey);
  }

  /// Delete stored embedding (for re-enrollment).
  Future<void> deleteEnrollment() async {
    final box = Hive.box(_hiveBoxName);
    await box.delete(_hiveKey);
  }

  /// Enroll by averaging embeddings from multiple captures for robustness.
  Future<void> enrollWithAveraging(List<List<double>> embeddings) async {
    if (embeddings.isEmpty) throw Exception('No embeddings to average');

    final averaged = List<double>.filled(_embeddingSize, 0);
    for (final emb in embeddings) {
      for (int i = 0; i < _embeddingSize; i++) {
        averaged[i] += emb[i] / embeddings.length;
      }
    }
    await saveEmbedding(averaged);
  }


  List<double> _imageToFloat32List(img.Image image) {
    final List<double> result = List.filled(
      _inputSize * _inputSize * 3,
      0.0,
    );
    int index = 0;
    for (int y = 0; y < _inputSize; y++) {
      for (int x = 0; x < _inputSize; x++) {
        final pixel = image.getPixel(x, y);
        result[index++] = (pixel.r.toDouble() - 127.5) / 127.5;
        result[index++] = (pixel.g.toDouble() - 127.5) / 127.5;
        result[index++] = (pixel.b.toDouble() - 127.5) / 127.5;
      }
    }
    return result; 
  }

  /// Convert CameraImage to ML Kit InputImage.
  InputImage? _convertCameraImage(CameraImage image, CameraDescription camera) {
    final format = InputImageFormatValue.fromRawValue(image.format.raw);
    if (format == null) return null;

    final rotation = InputImageRotationValue.fromRawValue(
      camera.sensorOrientation,
    );
    if (rotation == null) return null;

    return InputImage.fromBytes(
      bytes: _concatenatePlanes(image.planes),
      metadata: InputImageMetadata(
        size: ui.Size(image.width.toDouble(), image.height.toDouble()),
        rotation: rotation,
        format: format,
        bytesPerRow: image.planes.first.bytesPerRow,
      ),
    );
  }

  /// Concatenate all camera image planes into a single byte array.
  Uint8List _concatenatePlanes(List<Plane> planes) {
    final allBytes = BytesBuilder(copy: false);
    for (final plane in planes) {
      allBytes.add(plane.bytes);
    }
    return allBytes.toBytes();
  }

  // ─── Cleanup ───────────────────────────────────────────────

  void dispose() {
    _interpreter?.close();
    _faceDetector?.close();
    _isInitialized = false;
  }
}
