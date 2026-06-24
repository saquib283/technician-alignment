import 'dart:async';
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';
import 'package:image/image.dart' as img;
import 'package:technician_alignment/services/face_verification_service.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class FaceEnrollmentScreen extends StatefulWidget {
  const FaceEnrollmentScreen({super.key});

  @override
  State<FaceEnrollmentScreen> createState() => _FaceEnrollmentScreenState();
}

class _FaceEnrollmentScreenState extends State<FaceEnrollmentScreen>
    with TickerProviderStateMixin {
  final FaceVerificationService _faceService = FaceVerificationService();

  CameraController? _cameraController;
  bool _isInitializing = true;
  bool _isProcessing = false;
  bool _isEnrolled = false;

  String _statusMessage = 'Initializing camera...';
  IconData _statusIcon = Icons.hourglass_top_rounded;
  Color _statusColor = Colors.grey;

    int _capturedCount = 0;
  final List<List<double>> _capturedEmbeddings = [];
  static const int _requiredCaptures = 3;

  late AnimationController _pulseController;
  late AnimationController _successController;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);
    _successController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    );
    _initCamera();
  }

  Future<void> _initCamera() async {
    try {
      final status = await Permission.camera.request();
      if (!status.isGranted) {
        throw Exception('Camera permission denied');
      }

      await _faceService.initialize();
      final cameras = await availableCameras();
      final frontCamera = cameras.firstWhere(
        (c) => c.lensDirection == CameraLensDirection.front,
        orElse: () => cameras.first,
      );

      _cameraController = CameraController(
        frontCamera,
        ResolutionPreset.medium,
        enableAudio: false,
        imageFormatGroup: ImageFormatGroup.nv21,
      );

      await _cameraController!.initialize();

      if (mounted) {
        setState(() {
          _isInitializing = false;
          _statusMessage = 'Look straight at the camera';
          _statusIcon = Icons.face_rounded;
          _statusColor = Colors.blue;
        });
        _startFaceDetection();
      }
    } catch (e) {
      debugPrint('Error initializing camera in enrollment: $e');
      if (mounted) {
        setState(() {
          _isInitializing = false;
          _statusMessage = 'Camera Error: ${e.toString()}';
          _statusIcon = Icons.error_outline;
          _statusColor = Colors.red;
        });
      }
    }
  }

  void _startFaceDetection() {
    if (_cameraController == null || !_cameraController!.value.isInitialized) return;

    _cameraController!.startImageStream((CameraImage image) async {
      if (_isProcessing || _isEnrolled) return;
      _isProcessing = true;

      try {
        final cameras = await availableCameras();
        final frontCamera = cameras.firstWhere(
          (c) => c.lensDirection == CameraLensDirection.front,
          orElse: () => cameras.first,
        );

        final faces = await _faceService.detectFacesFromCamera(image, frontCamera);

        if (faces.isNotEmpty) {
          final face = faces.first;

          if (_faceService.isFaceStraight(face)) {
            if (mounted) {
              setState(() {
                _statusMessage = 'Face detected! Hold still...';
                _statusIcon = Icons.check_circle_outline;
                _statusColor = Colors.green;
              });
            }

            // Capture embedding
            await _captureEmbedding(image, face, frontCamera);
          } else {
            if (mounted) {
              setState(() {
                _statusMessage = 'Look straight at the camera';
                _statusIcon = Icons.face_rounded;
                _statusColor = Colors.orange;
              });
            }
          }
        } else {
          if (mounted) {
            setState(() {
              _statusMessage = 'Position your face in the circle';
              _statusIcon = Icons.face_rounded;
              _statusColor = Colors.blue;
            });
          }
        }
      } catch (_) {}

      _isProcessing = false;
    });
  }

  Future<void> _captureEmbedding(CameraImage image, Face face, CameraDescription camera) async {
    try {
      // Take a picture for higher quality embedding
      await _cameraController!.stopImageStream();

      final xFile = await _cameraController!.takePicture();
      final bytes = await xFile.readAsBytes();
      final decoded = img.decodeImage(bytes);

      if (decoded != null) {
        // Detect face from the still image
        final stillFaces = await _faceService.detectFacesFromFile(xFile.path);
        if (stillFaces.isNotEmpty) {
          final embedding = _faceService.generateEmbedding(decoded, stillFaces.first);
          _capturedEmbeddings.add(embedding);

          if (mounted) {
            setState(() {
              _capturedCount = _capturedEmbeddings.length;
              _statusMessage = 'Captured $_capturedCount/$_requiredCaptures';
            });
          }

          if (_capturedEmbeddings.length >= _requiredCaptures) {
            // Average and save
            await _faceService.enrollWithAveraging(_capturedEmbeddings);
            if (mounted) {
              setState(() {
                _isEnrolled = true;
                _statusMessage = 'Face enrolled successfully!';
                _statusIcon = Icons.verified_rounded;
                _statusColor = Colors.green;
              });
              _successController.forward();
              await Future.delayed(const Duration(seconds: 2));
              if (mounted) Navigator.of(context).pop(true);
            }
            return;
          }
        }
      }

      // Resume stream for next capture
      await Future.delayed(const Duration(milliseconds: 500));
      if (mounted && !_isEnrolled) {
        _startFaceDetection();
      }
    } catch (e) {
      if (mounted && !_isEnrolled) {
        _startFaceDetection();
      }
    }
  }

  @override
  void dispose() {
    _cameraController?.dispose();
    _pulseController.dispose();
    _successController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    
    return Scaffold(
      backgroundColor: const Color(0xFF0A0E21),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Colors.white),
          onPressed: () => Navigator.of(context).pop(false),
        ),
        title: Text(AppLocalizations.of(context)!.faceEnrollment,
          style: GoogleFonts.outfit(
            color: Colors.white,
            fontWeight: FontWeight.bold,
          ),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 16),

            // Instructions
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 32),
              child: Text(AppLocalizations.of(context)!.weNeedToCaptureYourFaceForSecurePunchinVerificationThisDataStaysOnYourDevice,
                textAlign: TextAlign.center,
                style: GoogleFonts.inter(
                  color: Colors.white60,
                  fontSize: 14,
                  height: 1.5,
                ),
              ),
            ),

            const SizedBox(height: 32),

            // Camera Preview with Animated Ring
            Expanded(
              child: Center(
                child: SizedBox(
                  width: 280,
                  height: 280,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      // Animated pulse ring
                      AnimatedBuilder(
                        animation: _pulseController,
                        builder: (context, child) {
                          return Container(
                            width: 270 + (_pulseController.value * 20),
                            height: 270 + (_pulseController.value * 20),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: _statusColor.withValues(
                                  alpha: 0.3 + (_pulseController.value * 0.3),
                                ),
                                width: 3,
                              ),
                            ),
                          );
                        },
                      ),

                      // Camera feed (circular)
                      ClipOval(
                        child: SizedBox(
                          width: 250,
                          height: 250,
                          child: _isInitializing
                              ? Container(
                                  color: Colors.grey.shade900,
                                  child: const Center(
                                    child: CircularProgressIndicator(
                                      color: Colors.white54,
                                    ),
                                  ),
                                )
                              : _cameraController != null &&
                                      _cameraController!.value.isInitialized
                                  ? FittedBox(
                                      fit: BoxFit.cover,
                                      child: SizedBox(
                                        width: _cameraController!
                                            .value.previewSize!.height,
                                        height: _cameraController!
                                            .value.previewSize!.width,
                                        child: CameraPreview(
                                          _cameraController!,
                                        ),
                                      ),
                                    )
                                  : Container(
                                      color: Colors.grey.shade900,
                                      child: const Icon(
                                        Icons.videocam_off,
                                        color: Colors.white54,
                                        size: 48,
                                      ),
                                    ),
                        ),
                      ),

                      // Success overlay
                      if (_isEnrolled)
                        ScaleTransition(
                          scale: CurvedAnimation(
                            parent: _successController,
                            curve: Curves.elasticOut,
                          ),
                          child: Container(
                            width: 250,
                            height: 250,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: Colors.green.withValues(alpha: 0.85),
                            ),
                            child: const Icon(
                              Icons.check_rounded,
                              color: Colors.white,
                              size: 80,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),

            const SizedBox(height: 24),

            // Progress Dots
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(_requiredCaptures, (i) {
                final isCaptured = i < _capturedCount;
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 300),
                  margin: const EdgeInsets.symmetric(horizontal: 6),
                  width: isCaptured ? 32 : 12,
                  height: 12,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(6),
                    color: isCaptured
                        ? Colors.greenAccent
                        : Colors.white.withValues(alpha: 0.2),
                  ),
                );
              }),
            ),

            const SizedBox(height: 24),

            // Status Message
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 32),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
              decoration: BoxDecoration(
                color: _statusColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: _statusColor.withValues(alpha: 0.3),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(_statusIcon, color: _statusColor, size: 24),
                  const SizedBox(width: 12),
                  Flexible(
                    child: AiTranslatedText(
                      _statusMessage,
                      style: GoogleFonts.inter(
                        color: _statusColor,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }
}
