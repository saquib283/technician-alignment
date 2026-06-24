import 'dart:async';
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image/image.dart' as img;
import 'package:technician_alignment/services/face_verification_service.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'package:go_router/go_router.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class FaceVerificationScreen extends StatefulWidget {
  final String jobId;
  const FaceVerificationScreen({super.key, required this.jobId});

  @override
  State<FaceVerificationScreen> createState() => _FaceVerificationScreenState();
}

class _FaceVerificationScreenState extends State<FaceVerificationScreen>
    with TickerProviderStateMixin {
  final FaceVerificationService _faceService = FaceVerificationService();
  final ApiService _apiService = ApiService();

  CameraController? _cameraController;
  bool _isInitializing = true;
  bool _isProcessing = false;
  bool _isVerified = false;

  String _statusMessage = 'Initializing verification...';
  IconData _statusIcon = Icons.fingerprint_rounded;
  Color _statusColor = Colors.grey;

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
      
      // Load enrolled face if exists
      bool hasEnrolledFace = _faceService.hasEnrolledFace();
      if (!hasEnrolledFace) {
        if (mounted) {
          setState(() {
            _isInitializing = false;
            _statusMessage = 'No enrolled face found. Contact Admin.';
            _statusIcon = Icons.error_outline;
            _statusColor = Colors.red;
          });
        }
        return;
      }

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
          _statusMessage = 'Look straight to Check-In';
          _statusIcon = Icons.face_rounded;
          _statusColor = Colors.blue;
        });
        _startVerification();
      }
    } catch (e) {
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

  void _startVerification() {
    if (_cameraController == null || !_cameraController!.value.isInitialized) return;

    _cameraController!.startImageStream((CameraImage image) async {
      if (_isProcessing || _isVerified) return;
      _isProcessing = true;

      try {
        final cameras = await availableCameras();
        final frontCamera = cameras.firstWhere((c) => c.lensDirection == CameraLensDirection.front);

        final faces = await _faceService.detectFacesFromCamera(image, frontCamera);

        if (faces.isNotEmpty) {
          final face = faces.first;
          if (_faceService.isFaceStraight(face)) {
            if (mounted) {
              setState(() {
                _statusMessage = 'Verifying identity...';
                _statusIcon = Icons.sync_rounded;
                _statusColor = Colors.orange;
              });
            }

            await _cameraController!.stopImageStream();
            final xFile = await _cameraController!.takePicture();
            final bytes = await xFile.readAsBytes();
            final decoded = img.decodeImage(bytes);

            if (decoded != null) {
              final stillFaces = await _faceService.detectFacesFromFile(xFile.path);
              if (stillFaces.isNotEmpty) {
                final liveEmbedding = _faceService.generateEmbedding(decoded, stillFaces.first);
                final (isMatch, distance) = _faceService.verifyAgainstStored(liveEmbedding);
                
                if (isMatch) {
                  // High confidence match!
                  if (mounted) {
                    setState(() {
                      _isVerified = true;
                      _statusMessage = 'Verified! Distance: ${distance.toStringAsFixed(2)}';
                      _statusIcon = Icons.verified_rounded;
                      _statusColor = Colors.green;
                    });
                    _successController.forward();
                  }

                  // Perform actual backend check-in
                  await _performCheckIn();

                  await Future.delayed(const Duration(seconds: 2));
                  if (mounted) context.go('/home'); // Or pop depending on nav stack
                  return;
                } else {
                  if (mounted) {
                    setState(() {
                      _statusMessage = 'Face did not match. Try again.';
                      _statusIcon = Icons.cancel_rounded;
                      _statusColor = Colors.red;
                    });
                  }
                  await Future.delayed(const Duration(seconds: 1));
                  if (mounted && !_isVerified) _startVerification();
                  return;
                }
              }
            }
          }
        }
      } catch (e) {
        debugPrint(e.toString());
      }

      _isProcessing = false;
    });
  }

  Future<void> _performCheckIn() async {
    try {
      final token = await _apiService.getToken();
      await http.put(
        Uri.parse('${ApiService.baseUrl}/jobs/${widget.jobId}/status'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({
          'status': 'OnSite',
          'otp': null, // OTP moved to InProgress stage
        }),
      );
    } catch (e) {
      debugPrint('Error auto checking in: $e');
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
          onPressed: () => context.pop(),
        ),
        title: Text(AppLocalizations.of(context)!.biometricCheckin,
          style: GoogleFonts.outfit(color: Colors.white, fontWeight: FontWeight.bold),
        ),
        centerTitle: true,
      ),
      body: SafeArea(
        child: Column(
          children: [
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 32),
              child: Text(AppLocalizations.of(context)!.youHaveArrivedAtTheJobSitePleaseVerifyYourIdentityToCheckin,
                textAlign: TextAlign.center,
                style: GoogleFonts.inter(color: Colors.white60, fontSize: 14, height: 1.5),
              ),
            ),
            const SizedBox(height: 32),
            Expanded(
              child: Center(
                child: SizedBox(
                  width: 280,
                  height: 280,
                  child: Stack(
                    alignment: Alignment.center,
                    children: [
                      AnimatedBuilder(
                        animation: _pulseController,
                        builder: (context, child) {
                          return Container(
                            width: 270 + (_pulseController.value * 20),
                            height: 270 + (_pulseController.value * 20),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: _statusColor.withValues(alpha: 0.3 + (_pulseController.value * 0.3)),
                                width: 3,
                              ),
                            ),
                          );
                        },
                      ),
                      ClipOval(
                        child: SizedBox(
                          width: 250,
                          height: 250,
                          child: _isInitializing
                              ? Container(color: Colors.grey.shade900, child: const Center(child: CircularProgressIndicator()))
                              : _cameraController != null && _cameraController!.value.isInitialized
                                  ? FittedBox(
                                      fit: BoxFit.cover,
                                      child: SizedBox(
                                        width: _cameraController!.value.previewSize!.height,
                                        height: _cameraController!.value.previewSize!.width,
                                        child: CameraPreview(_cameraController!),
                                      ),
                                    )
                                  : Container(color: Colors.grey.shade900, child: const Icon(Icons.videocam_off, color: Colors.white54, size: 48)),
                        ),
                      ),
                      if (_isVerified)
                        ScaleTransition(
                          scale: CurvedAnimation(parent: _successController, curve: Curves.elasticOut),
                          child: Container(
                            width: 250, height: 250,
                            decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.green.withValues(alpha: 0.85)),
                            child: const Icon(Icons.check_rounded, color: Colors.white, size: 80),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 24),
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 32),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
              decoration: BoxDecoration(
                color: _statusColor.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: _statusColor.withValues(alpha: 0.3)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(_statusIcon, color: _statusColor, size: 24),
                  const SizedBox(width: 12),
                  Flexible(
                    child: AiTranslatedText(
                      _statusMessage,
                      style: GoogleFonts.inter(color: _statusColor, fontSize: 15, fontWeight: FontWeight.w600),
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
