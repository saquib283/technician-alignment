import 'dart:async';
import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image/image.dart' as img;
import 'package:intl/intl.dart';

import 'package:technician_alignment/services/punch_service.dart';
import 'package:technician_alignment/services/background_location_service.dart';
import 'package:technician_alignment/services/face_verification_service.dart';
import 'package:technician_alignment/screens/face_enrollment_screen.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:image_picker/image_picker.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class PunchScreen extends StatefulWidget {
  const PunchScreen({super.key});

  @override
  State<PunchScreen> createState() => _PunchScreenState();
}

class _PunchScreenState extends State<PunchScreen>
    with TickerProviderStateMixin {
  final PunchService _punchService = PunchService();
  final BackgroundLocationService _locationService =
      BackgroundLocationService();
  final FaceVerificationService _faceService = FaceVerificationService();

  // Punch state
  bool _isPunchedIn = false;
  bool _isLoading = true;
  bool _isProcessing = false;
  Map<String, dynamic>? _activePunch;
  List<dynamic> _todayPunches = [];

  // Face verification state
  CameraController? _cameraController;
  bool _cameraReady = false;
  bool _faceVerified = false;
  bool _isVerifying = false;
  String _faceStatus = 'Initializing...';
  Color _faceStatusColor = Colors.grey;
  IconData _faceStatusIcon = Icons.hourglass_top_rounded;

  // Clock timer
  Timer? _clockTimer;
  String _currentTime = '';
  String _currentDate = '';

  // Animations
  late AnimationController _scanRingController;
  late AnimationController _verifiedPulseController;

  @override
  void initState() {
    super.initState();

    _scanRingController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    _verifiedPulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );

    _updateClock();
    _clockTimer = Timer.periodic(const Duration(seconds: 1), (_) => _updateClock());

    _initialize();
  }

  void _updateClock() {
    if (!mounted) return;
    setState(() {
      _currentTime = DateFormat('hh:mm a').format(DateTime.now());
      _currentDate = DateFormat('EEEE, MMMM d').format(DateTime.now());
    });
  }

  Future<void> _initialize() async {
    await _loadPunchStatus();
    await _initFaceVerification();
  }

  Future<void> _loadPunchStatus() async {
    try {
      final result = await _punchService.getPunchStatus();
      if (mounted) {
        setState(() {
          _isPunchedIn = result['punchedIn'] == true;
          _activePunch = result['activePunch'];
          _todayPunches = result['todayPunches'] ?? [];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _initFaceVerification() async {
    try {
      await _faceService.initialize();

      // Check if face is enrolled
      if (!_faceService.hasEnrolledFace()) {
        if (mounted) {
          setState(() {
            _faceStatus = 'Face not enrolled';
            _faceStatusColor = Colors.orange;
            _faceStatusIcon = Icons.face_rounded;
          });
        }
        return;
      }

      await _initCamera();
    } catch (e) {
      if (mounted) {
        setState(() {
          _faceStatus = 'Face verification unavailable';
          _faceStatusColor = Colors.orange;
          _faceStatusIcon = Icons.warning_amber_rounded;
        });
      }
    }
  }

  Future<void> _initCamera() async {
    try {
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
          _cameraReady = true;
          _faceStatus = 'Position your face';
          _faceStatusColor = Colors.blue;
          _faceStatusIcon = Icons.face_rounded;
        });
        _startFaceStream();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _faceStatus = 'Camera unavailable';
          _faceStatusColor = Colors.red;
          _faceStatusIcon = Icons.videocam_off_rounded;
        });
      }
    }
  }

  void _startFaceStream() {
    if (_cameraController == null || !_cameraController!.value.isInitialized) return;

    _cameraController!.startImageStream((CameraImage image) async {
      if (_isVerifying || _faceVerified) return;
      _isVerifying = true;

      try {
        final cameras = await availableCameras();
        final frontCamera = cameras.firstWhere(
          (c) => c.lensDirection == CameraLensDirection.front,
          orElse: () => cameras.first,
        );

        final faces = await _faceService.detectFacesFromCamera(image, frontCamera);

        if (faces.isNotEmpty && mounted) {
          final face = faces.first;
          setState(() {
            // _faceDetected assignment removed
            _faceStatus = 'Face detected — verifying...';
            _faceStatusColor = Colors.amber;
            _faceStatusIcon = Icons.pending_rounded;
          });

          if (_faceService.isFaceStraight(face)) {
            // Take still photo for embedding
            await _cameraController!.stopImageStream();
            final xFile = await _cameraController!.takePicture();
            final bytes = await xFile.readAsBytes();
            final decoded = img.decodeImage(bytes);

            if (decoded != null) {
              final stillFaces = await _faceService.detectFacesFromFile(xFile.path);
              if (stillFaces.isNotEmpty) {
                final embedding = _faceService.generateEmbedding(decoded, stillFaces.first);
                final (isMatch, distance) = _faceService.verifyAgainstStored(embedding);

                if (mounted) {
                  setState(() {
                    // _verificationDistance assignment removed
                    if (isMatch) {
                      _faceVerified = true;
                      _faceStatus = 'Identity verified ✓';
                      _faceStatusColor = Colors.green;
                      _faceStatusIcon = Icons.verified_rounded;
                      _verifiedPulseController.forward();
                      HapticFeedback.mediumImpact();
                    } else {
                      _faceStatus = 'Face not recognized';
                      _faceStatusColor = Colors.red;
                      _faceStatusIcon = Icons.error_outline_rounded;
                    }
                  });

                  if (isMatch) {
                    await Future.delayed(const Duration(milliseconds: 500));
                    if (mounted) {
                      await _handlePunch();
                    }
                  } else {
                    await Future.delayed(const Duration(seconds: 2));
                    if (mounted && !_faceVerified) {
                      _startFaceStream();
                    }
                  }
                  if (mounted) setState(() => _isVerifying = false);
                  return;
                }
              }
            }

            // Resume if embedding failed
            if (mounted && !_faceVerified) _startFaceStream();
          }
        } else if (mounted) {
          setState(() {
            // _faceDetected assignment removed
            _faceStatus = 'Position your face';
            _faceStatusColor = Colors.blue;
            _faceStatusIcon = Icons.face_rounded;
          });
        }
      } catch (_) {}

      _isVerifying = false;
    });
  }

  Future<void> _handlePunch() async {
    setState(() => _isProcessing = true);

    try {
      Position? position;
      try {
        position = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
          ),
        ).timeout(const Duration(seconds: 10));
      } on TimeoutException {
        position = await Geolocator.getLastKnownPosition();
        if (position == null) {
          throw Exception('Location unavailable.');
        }
      }

      if (_isPunchedIn) {
        await _punchService.punchOut(position.latitude, position.longitude);
        _locationService.stopTracking();
        if (mounted) {
          ErrorHandler.showSuccessToast(context, 'Punch out recorded!');
        }
      } else {
        await _punchService.punchIn(position.latitude, position.longitude);
        _locationService.startTracking();
        if (mounted) {
          ErrorHandler.showSuccessToast(context, 'Punch in recorded!');
        }
      }

      await _loadPunchStatus();
      
      setState(() {
        _faceStatus = _isPunchedIn ? 'Punched In Successfully' : 'Punched Out Successfully';
        _faceStatusColor = Colors.blue;
        _faceStatusIcon = Icons.check_circle_rounded;
      });
    } catch (e) {
      if (mounted) {
        final overrideData = await _showOverrideDialog();
        if (overrideData != null && mounted) {
          setState(() => _isProcessing = true);
          try {
            if (_isPunchedIn) {
              await _punchService.punchOut(0, 0,
                  overrideReason: overrideData['reason'],
                  overridePhoto: overrideData['photoPath']);
              _locationService.stopTracking();
              if (mounted) ErrorHandler.showSuccessToast(context, 'Manual punch out recorded.');
            } else {
              await _punchService.punchIn(0, 0,
                  overrideReason: overrideData['reason'],
                  overridePhoto: overrideData['photoPath']);
              _locationService.startTracking();
              if (mounted) ErrorHandler.showSuccessToast(context, 'Manual punch in recorded.');
            }
            await _loadPunchStatus();
            
            setState(() {
              _faceStatus = _isPunchedIn ? 'Punched In Successfully' : 'Punched Out Successfully';
              _faceStatusColor = Colors.blue;
              _faceStatusIcon = Icons.check_circle_rounded;
            });
          } catch (err) {
            if (mounted) {
              ErrorHandler.showErrorSnackbar(context, 'Failed to record manual punch.');
              _resetFaceAndRestartStream();
            }
          }
        } else if (mounted) {
          ErrorHandler.showErrorSnackbar(context, 'Punch failed. Try again.');
          _resetFaceAndRestartStream();
        }
      }
    }

    if (mounted) setState(() => _isProcessing = false);
  }

  void _resetFaceAndRestartStream() {
    if (!mounted) return;
    setState(() {
      _faceVerified = false;
      _faceStatus = 'Position your face to try again';
      _faceStatusColor = Colors.blue;
      _faceStatusIcon = Icons.face_rounded;
    });
    _verifiedPulseController.reset();
    if (_cameraController != null && _faceService.hasEnrolledFace()) {
      _startFaceStream();
    }
  }

  Future<Map<String, String>?> _showOverrideDialog() async {
    final reasonController = TextEditingController();
    String? photoPath;

    return showDialog<Map<String, String>>(
      context: context,
      barrierDismissible: false,
      builder: (context) => StatefulBuilder(
        builder: (context, setStateDialog) {
          final colorScheme = Theme.of(context).colorScheme;
          return AlertDialog(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
            title: Row(
              children: [
                Icon(Icons.warning_amber_rounded, color: Colors.orange.shade700),
                const SizedBox(width: 12),
                Text(AppLocalizations.of(context)!.manualOverride),
              ],
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(AppLocalizations.of(context)!.overrideReasonDesc,
                  style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 14),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: reasonController,
                  decoration: InputDecoration(
                    labelText: 'Reason',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                    filled: true,
                  ),
                  maxLines: 2,
                ),
                const SizedBox(height: 16),
                OutlinedButton.icon(
                  onPressed: () async {
                    final picker = ImagePicker();
                    final image = await picker.pickImage(source: ImageSource.camera);
                    if (image != null) {
                      setStateDialog(() => photoPath = image.path);
                    }
                  },
                  icon: Icon(photoPath != null ? Icons.check_circle : Icons.camera_alt),
                  label: AiTranslatedText(photoPath != null ? 'Photo Captured ✓' : 'Capture Photo'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, null),
                child: Text(AppLocalizations.of(context)!.cancel),
              ),
              FilledButton(
                onPressed: (reasonController.text.isNotEmpty && photoPath != null)
                    ? () => Navigator.pop(context, {
                          'reason': reasonController.text,
                          'photoPath': photoPath!,
                        })
                    : null,
                child: Text(AppLocalizations.of(context)!.submit),
              ),
            ],
          );
        },
      ),
    );
  }

  Future<void> _handleEnrollFace() async {
    final result = await Navigator.of(context).push<bool>(
      MaterialPageRoute(builder: (_) => const FaceEnrollmentScreen()),
    );
    if (result == true && mounted) {
      ErrorHandler.showSuccessToast(context, 'Face enrolled successfully!');
      _initCamera();
    }
  }

  String _formatDuration(DateTime from) {
    final diff = DateTime.now().difference(from);
    final h = diff.inHours;
    final m = diff.inMinutes % 60;
    return '${h}h ${m}m';
  }

  String _formatDurationBetween(DateTime from, DateTime to) {
    final diff = to.difference(from);
    final h = diff.inHours;
    final m = diff.inMinutes % 60;
    return '${h}h ${m}m';
  }

  @override
  void dispose() {
    _clockTimer?.cancel();
    _cameraController?.dispose();
    _scanRingController.dispose();
    _verifiedPulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF0A0E21) : const Color(0xFFF5F7FA),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: IconButton(
          icon: Icon(Icons.arrow_back_rounded, color: isDark ? Colors.white : colorScheme.onSurface),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(AppLocalizations.of(context)!.attendance,
          style: GoogleFonts.outfit(
            fontWeight: FontWeight.bold,
            color: isDark ? Colors.white : colorScheme.onSurface,
          ),
        ),
        centerTitle: true,
        actions: [
          IconButton(
            icon: Icon(Icons.refresh_rounded, color: isDark ? Colors.white70 : colorScheme.onSurfaceVariant),
            onPressed: () {
              setState(() => _isLoading = true);
              _initialize();
            },
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 100),
              child: SizedBox(
                width: double.infinity,
                child: Column(
                  children: [
                  // ── Date & Clock ──
                  _buildClockSection(isDark),
                  const SizedBox(height: 40),

                  // ── Camera Preview ──
                  _buildCameraCard(isDark, colorScheme),
                  const SizedBox(height: 48),

                  // ── Today's Activity Log ──
                  _buildActivityLog(isDark, colorScheme),
                ],
              ),
            ),
            ),
    );
  }

  Widget _buildCameraCard(bool isDark, ColorScheme colorScheme) {
    final hasEnrolledFace = _faceService.isInitialized && _faceService.hasEnrolledFace();

    return Column(
      children: [
        // Camera Preview Circle
        Container(
          width: 220,
          height: 220,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: isDark ? const Color(0xFF1E2340) : Colors.white,
            boxShadow: [
              BoxShadow(
                color: _faceVerified
                    ? Colors.greenAccent.withValues(alpha: 0.2)
                    : Colors.black.withValues(alpha: isDark ? 0.3 : 0.06),
                blurRadius: 32,
                offset: const Offset(0, 12),
              ),
            ],
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              // Animated scan ring
              if (!_faceVerified)
                AnimatedBuilder(
                  animation: _scanRingController,
                  builder: (context, _) {
                    return Transform.rotate(
                      angle: _scanRingController.value * 6.28,
                      child: Container(
                        width: 216,
                        height: 216,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.transparent, width: 3),
                          gradient: SweepGradient(
                            colors: [
                              _faceStatusColor.withValues(alpha: 0),
                              _faceStatusColor.withValues(alpha: 0.6),
                              _faceStatusColor.withValues(alpha: 0),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),

              // Verified glow ring
              if (_faceVerified)
                AnimatedBuilder(
                  animation: _verifiedPulseController,
                  builder: (context, _) {
                    return Container(
                      width: 216,
                      height: 216,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: Colors.greenAccent.withValues(alpha: 0.7),
                          width: 3,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.greenAccent.withValues(alpha: 0.3),
                            blurRadius: 24,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                    );
                  },
                ),

              // Camera feed
              ClipOval(
                child: SizedBox(
                  width: 200,
                  height: 200,
                  child: _cameraReady && _cameraController != null
                      ? FittedBox(
                          fit: BoxFit.cover,
                          child: SizedBox(
                            width: _cameraController!.value.previewSize!.height,
                            height: _cameraController!.value.previewSize!.width,
                            child: CameraPreview(_cameraController!),
                          ),
                        )
                      : Container(
                          color: isDark ? const Color(0xFF14182B) : const Color(0xFFF8FAFC),
                          child: Icon(
                            hasEnrolledFace ? Icons.face_rounded : Icons.face_retouching_natural,
                            size: 64,
                            color: isDark ? Colors.white24 : Colors.grey.shade400,
                          ),
                        ),
                ),
              ),

              // Verified badge overlay
              if (_faceVerified)
                Positioned(
                  bottom: 12,
                  right: 12,
                  child: Container(
                    padding: const EdgeInsets.all(6),
                    decoration: const BoxDecoration(
                      color: Colors.greenAccent,
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.check, color: Colors.black, size: 24),
                  ),
                ),
            ],
          ),
        ),

        const SizedBox(height: 24),

        // Status chip
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
          decoration: BoxDecoration(
            color: _faceStatusColor.withValues(alpha: isDark ? 0.15 : 0.1),
            borderRadius: BorderRadius.circular(30),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(_faceStatusIcon, color: _faceStatusColor, size: 18),
              const SizedBox(width: 8),
              AiTranslatedText(
                _faceStatus,
                style: GoogleFonts.inter(
                  color: _faceStatusColor,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),

        // Enroll button if no face enrolled
        if (!hasEnrolledFace && _faceService.isInitialized) ...[
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _handleEnrollFace,
            icon: const Icon(Icons.face_retouching_natural, size: 20),
            label: Text(AppLocalizations.of(context)!.enrollYourFace),
            style: FilledButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(24),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildClockSection(bool isDark) {
    return Column(
      children: [
        AiTranslatedText(
          _currentDate,
          style: GoogleFonts.inter(
            color: isDark ? Colors.white70 : Colors.black54,
            fontSize: 16,
            fontWeight: FontWeight.w500,
          ),
        ),
        const SizedBox(height: 4),
        AiTranslatedText(
          _currentTime,
          style: GoogleFonts.outfit(
            color: isDark ? Colors.white : Colors.black87,
            fontSize: 56,
            fontWeight: FontWeight.bold,
            letterSpacing: 1.5,
          ),
        ),
        if (_isPunchedIn && _activePunch != null) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              color: Colors.greenAccent.withValues(alpha: isDark ? 0.15 : 0.1),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 8,
                  height: 8,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.greenAccent,
                  ),
                ),
                const SizedBox(width: 8),
                AiTranslatedText(
                  'On shift for ${_formatDuration(DateTime.parse(_activePunch!['punchInAt']))}',
                  style: GoogleFonts.inter(
                    color: Colors.greenAccent,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildActivityLog(bool isDark, ColorScheme colorScheme) {
    if (_todayPunches.isEmpty) {
      return Container(
        padding: const EdgeInsets.all(32),
        decoration: BoxDecoration(
          color: isDark ? Colors.white.withValues(alpha: 0.04) : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isDark ? Colors.white.withValues(alpha: 0.06) : Colors.grey.withValues(alpha: 0.1),
          ),
        ),
        child: Column(
          children: [
            Icon(
              Icons.history_rounded,
              size: 40,
              color: isDark ? Colors.white24 : Colors.grey.shade300,
            ),
            const SizedBox(height: 12),
            Text(AppLocalizations.of(context)!.noPunchesToday,
              style: GoogleFonts.inter(
                color: isDark ? Colors.white38 : Colors.grey.shade500,
                fontSize: 15,
              ),
            ),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(
              Icons.timeline_rounded,
              size: 20,
              color: isDark ? Colors.white54 : Colors.grey.shade600,
            ),
            const SizedBox(width: 8),
            Text(AppLocalizations.of(context)!.todaysActivity,
              style: GoogleFonts.outfit(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                color: isDark ? Colors.white : Colors.black87,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        ..._todayPunches.asMap().entries.map((entry) {
          final index = entry.key;
          final punch = entry.value;
          final punchIn = DateTime.parse(punch['punchInAt']).toLocal();
          final punchOut = punch['punchOutAt'] != null
              ? DateTime.parse(punch['punchOutAt']).toLocal()
              : null;
          final isActive = punchOut == null;
          final duration = punchOut != null
              ? _formatDurationBetween(punchIn, punchOut)
              : _formatDuration(punchIn);

          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Timeline dot + line
                Column(
                  children: [
                    Container(
                      width: 14,
                      height: 14,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: isActive ? Colors.greenAccent : colorScheme.primary,
                        boxShadow: isActive
                            ? [BoxShadow(color: Colors.greenAccent.withValues(alpha: 0.5), blurRadius: 8)]
                            : [],
                      ),
                    ),
                    if (index < _todayPunches.length - 1)
                      Container(
                        width: 2,
                        height: 50,
                        color: isDark ? Colors.white.withValues(alpha: 0.1) : Colors.grey.withValues(alpha: 0.2),
                      ),
                  ],
                ),
                const SizedBox(width: 16),
                // Details
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: isDark
                          ? Colors.white.withValues(alpha: 0.04)
                          : (isActive ? Colors.green.shade50 : Colors.white),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: isActive
                            ? Colors.greenAccent.withValues(alpha: 0.3)
                            : (isDark ? Colors.white.withValues(alpha: 0.06) : Colors.grey.withValues(alpha: 0.1)),
                      ),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              AiTranslatedText(
                                '${DateFormat('h:mm a').format(punchIn)} → ${punchOut != null ? DateFormat('h:mm a').format(punchOut) : 'Active'}',
                                style: GoogleFonts.inter(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                  color: isDark ? Colors.white : Colors.black87,
                                ),
                              ),
                              const SizedBox(height: 4),
                              AiTranslatedText(
                                duration,
                                style: GoogleFonts.inter(
                                  fontSize: 12,
                                  color: isActive
                                      ? Colors.greenAccent
                                      : (isDark ? Colors.white38 : Colors.grey.shade600),
                                  fontWeight: isActive ? FontWeight.w600 : FontWeight.normal,
                                ),
                              ),
                            ],
                          ),
                        ),
                        Icon(
                          isActive ? Icons.timelapse_rounded : Icons.check_circle_rounded,
                          color: isActive ? Colors.greenAccent : Colors.green,
                          size: 22,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}
