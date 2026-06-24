import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:camera/camera.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/services/location_service.dart';
import 'package:technician_alignment/services/background_location_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:intl/intl.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class AttendanceScreen extends StatefulWidget {
  const AttendanceScreen({super.key});

  @override
  State<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends State<AttendanceScreen> {
  CameraController? _cameraController;
  final FaceDetector _faceDetector = FaceDetector(
    options: FaceDetectorOptions(
      enableContours: true,
      enableLandmarks: true,
      performanceMode: FaceDetectorMode.fast,
    ),
  );

  bool _isProcessingImage = false;
  bool _isInitializing = true;
  bool _isLoading = true;
  String _status = 'punched_out'; // 'punched_in' or 'punched_out'
  String _feedback = 'Align your face in the circle';
  bool _faceAligned = false;
  String? _manualTargetType;

  final ApiService _apiService = ApiService();
  final LocationService _locationService = LocationService();

  @override
  void initState() {
    super.initState();
    _fetchStatus();
    _initCamera();
  }

  Future<void> _fetchStatus() async {
    try {
      final res = await _apiService.getAttendanceStatus();
      if (mounted) {
        setState(() {
          _status = res['status'];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to fetch attendance status');
      }
    }
  }

  Future<void> _initCamera() async {
    try {
      final status = await Permission.camera.request();
      if (!status.isGranted) {
        if (mounted) {
          setState(() {
            _isInitializing = false;
            _feedback = 'कैमरा की अनुमति आवश्यक है'; // Camera permission required
          });
          ErrorHandler.showErrorSnackbar(context, 'Camera permission is required');
        }
        return;
      }

      final cameras = await availableCameras();
      final frontCamera = cameras.firstWhere(
        (camera) => camera.lensDirection == CameraLensDirection.front,
        orElse: () => cameras.first,
      );

      _cameraController = CameraController(
        frontCamera,
        ResolutionPreset.medium,
        enableAudio: false,
        imageFormatGroup: defaultTargetPlatform == TargetPlatform.android ? ImageFormatGroup.nv21 : ImageFormatGroup.bgra8888,
      );

      await _cameraController!.initialize();
      if (mounted) {
        setState(() {
          _isInitializing = false;
        });
        _cameraController!.startImageStream(_processCameraImage);
      }
    } catch (e) {
      debugPrint('Error initializing camera: $e');
      if (mounted) {
        setState(() => _isInitializing = false);
        ErrorHandler.showErrorSnackbar(context, 'Could not access camera');
      }
    }
  }

  Future<void> _processCameraImage(CameraImage image) async {
    if (_isProcessingImage || _faceAligned || _isLoading) return;
    _isProcessingImage = true;

    try {
      final WriteBuffer allBytes = WriteBuffer();
      for (final Plane plane in image.planes) {
        allBytes.putUint8List(plane.bytes);
      }
      final bytes = allBytes.done().buffer.asUint8List();

      final Size imageSize = Size(image.width.toDouble(), image.height.toDouble());
      
      final imageRotation = InputImageRotationValue.fromRawValue(_cameraController!.description.sensorOrientation) ?? InputImageRotation.rotation270deg;
      
      final inputImageFormat = InputImageFormatValue.fromRawValue(image.format.raw) ?? InputImageFormat.nv21;
      
      final inputImageData = InputImageMetadata(
        size: imageSize,
        rotation: imageRotation,
        format: inputImageFormat,
        bytesPerRow: image.planes[0].bytesPerRow,
      );

      final inputImage = InputImage.fromBytes(bytes: bytes, metadata: inputImageData);
      
      final faces = await _faceDetector.processImage(inputImage);

      if (mounted) {
        if (faces.isEmpty) {
          setState(() {
            _feedback = 'कृपया अपना चेहरा सर्कल में लाएं'; // Please align your face in the circle
          });
        } else if (faces.length > 1) {
          setState(() {
            _feedback = 'एक से अधिक चेहरे'; // Multiple faces
          });
        } else {
          final face = faces.first;
          
          // Check if face is roughly centered and large enough
          final rect = face.boundingBox;
          final screenCenter = Offset(imageSize.width / 2, imageSize.height / 2);
          final faceCenter = Offset(rect.left + rect.width / 2, rect.top + rect.height / 2);
          
          final dx = (screenCenter.dx - faceCenter.dx).abs();
          final dy = (screenCenter.dy - faceCenter.dy).abs();
          
          if (dx > imageSize.width * 0.2 || dy > imageSize.height * 0.2) {
            setState(() {
              _feedback = 'चेहरा बीच में लाएं'; // Center your face
            });
          } else if (rect.width < imageSize.width * 0.3) {
            setState(() {
              _feedback = 'चेहरा पास लाएं'; // Move closer
            });
          } else {
            setState(() {
              _feedback = 'चेहरा बीच में है, कृपया बटन दबाएं'; // Face is centered, please press button
              _faceAligned = true;
            });
            // We NO LONGER auto-punch here. The user must explicitly press the button.
          }
        }
      }
    } catch (e) {
      debugPrint('Face detection error: $e');
    } finally {
      _isProcessingImage = false;
    }
  }

  Future<void> _captureAndPunch() async {
    try {
      await _cameraController!.stopImageStream();
      final xFile = await _cameraController!.takePicture();
      final bytes = await xFile.readAsBytes();
      final base64Image = base64Encode(bytes);

      setState(() => _isLoading = true);

      final pos = await _locationService.getCurrentLocation();
      if (pos == null) throw Exception('Location is required');

      final targetType = _manualTargetType ?? (_status == 'punched_in' ? 'out' : 'in');

      await _apiService.punchAttendance(
        imageBase64: base64Image,
        lat: pos.latitude,
        lng: pos.longitude,
        type: targetType,
      );

      if (mounted) {
        setState(() {
          _isLoading = false;
          _feedback = targetType == 'in' ? 'Punched In Successfully ✓' : 'Punched Out Successfully ✓';
        });
        
        // Start or stop background location tracking based on punch state
        if (targetType == 'in') {
          BackgroundLocationService().startTracking();
        } else {
          BackgroundLocationService().stopTracking();
        }

        // We do NOT pop the context, but we keep the camera stopped.
        // We also dispose of the camera so it fully closes.
        await _cameraController?.dispose();
        _cameraController = null;
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
          _faceAligned = false;
          _feedback = 'कृपया अपना चेहरा सर्कल में लाएं';
        });
        ErrorHandler.showErrorSnackbar(context, e.toString());
        // Resume feed since punch failed
        if (_cameraController != null && _cameraController!.value.isInitialized) {
          _cameraController!.startImageStream(_processCameraImage);
        }
      }
    }
  }

  @override
  void dispose() {
    _cameraController?.dispose();
    _faceDetector.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Scaffold(
      backgroundColor: isDark ? colorScheme.surface : const Color(0xFFF7F9FA),
      appBar: AppBar(
        elevation: 0,
        backgroundColor: Colors.transparent,
        leading: IconButton(
          icon: Icon(Icons.arrow_back, color: isDark ? Colors.white : Colors.black87),
          onPressed: () => Navigator.pop(context),
        ),
        title: Text(
          AppLocalizations.of(context)!.attendance,
          style: TextStyle(color: isDark ? Colors.white : Colors.black87, fontWeight: FontWeight.w900, fontSize: 20),
        ),
        centerTitle: true,
        actions: [
          IconButton(
            icon: Icon(Icons.refresh, color: isDark ? Colors.white : Colors.black87),
            onPressed: () => _fetchStatus(),
          ),
        ],
      ),
      body: _isLoading || _isInitializing
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              child: Column(
                children: [
                  _buildCameraCard(isDark, colorScheme),
                  const SizedBox(height: 16),
                  _buildTimeSection(isDark),
                  const SizedBox(height: 32),
                  _buildTodayActivity(isDark),
                  const SizedBox(height: 32),
                ],
              ),
            ),
    );
  }

  Widget _buildCameraCard(bool isDark, ColorScheme colorScheme) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(32),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 20,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        children: [
          // Circular camera
          Container(
            width: 220,
            height: 220,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(
                color: _faceAligned ? Colors.green : Colors.orange.shade300,
                width: 6,
              ),
              boxShadow: [
                BoxShadow(
                  color: (_faceAligned ? Colors.green : Colors.orange.shade300).withValues(alpha: 0.2),
                  blurRadius: 15,
                  spreadRadius: 2,
                )
              ]
            ),
            child: ClipOval(
              child: _cameraController != null && _cameraController!.value.isInitialized
                  ? CameraPreview(_cameraController!)
                  : Container(
                      color: Colors.grey.shade200,
                      child: Icon(
                        _feedback.contains('✓') ? Icons.check_circle : Icons.face_retouching_natural, 
                        size: 80, 
                        color: _feedback.contains('✓') ? Colors.green : Colors.grey.shade400
                      ),
                    ),
            ),
          ),
          const SizedBox(height: 24),
          // Status Feedback Pill
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            decoration: BoxDecoration(
              color: _faceAligned ? Colors.green.shade50 : Colors.orange.shade50,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _faceAligned ? Colors.green.shade200 : Colors.orange.shade200),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  _faceAligned ? Icons.check_circle_outline : Icons.warning_amber_rounded,
                  color: _faceAligned ? Colors.green.shade700 : Colors.orange.shade800,
                  size: 20,
                ),
                const SizedBox(width: 8),
                AiTranslatedText(
                  _feedback,
                  style: TextStyle(
                    color: _faceAligned ? Colors.green.shade700 : Colors.orange.shade800,
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          // Big Camera Shutter Button
          if (_cameraController != null && _cameraController!.value.isInitialized && !_feedback.contains('✓'))
            SizedBox(
              width: double.infinity,
              height: 60,
              child: FilledButton.icon(
                onPressed: _faceAligned && !_isLoading ? _captureAndPunch : null,
                icon: _isLoading 
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Icon(Icons.camera_alt, size: 28),
                label: AiTranslatedText(
                  _isLoading 
                      ? 'Processing...' 
                      : ((_manualTargetType ?? (_status == 'punched_in' ? 'out' : 'in')) == 'in' ? 'Punch In' : 'Punch Out'),
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                style: FilledButton.styleFrom(
                  backgroundColor: (_manualTargetType ?? (_status == 'punched_in' ? 'out' : 'in')) == 'in' 
                      ? Colors.green.shade600 
                      : Colors.orange.shade600,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                  elevation: 4,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildTimeSection(bool isDark) {
    final now = DateTime.now();
    final dateStr = DateFormat('EEEE, MMMM d').format(now);
    final timeStr = DateFormat('hh:mm a').format(now);

    return Column(
      children: [
        AiTranslatedText(dateStr, style: TextStyle(color: isDark ? Colors.white70 : Colors.grey.shade600, fontSize: 14, fontWeight: FontWeight.w600)),
        const SizedBox(height: 4),
        AiTranslatedText(timeStr, style: TextStyle(color: isDark ? Colors.white : Colors.black87, fontSize: 48, fontWeight: FontWeight.w900, letterSpacing: -1)),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          decoration: BoxDecoration(
            color: Colors.greenAccent.withValues(alpha: 0.15),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: Colors.greenAccent.withValues(alpha: 0.3)),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 8, height: 8,
                decoration: const BoxDecoration(color: Colors.greenAccent, shape: BoxShape.circle),
              ),
              const SizedBox(width: 8),
              Text(AppLocalizations.of(context)!.k1h10m, // Hardcoded for mockup parity
                style: TextStyle(color: Colors.green.shade400, fontWeight: FontWeight.bold, fontSize: 13),
              ),
            ],
          ),
        ),
      ],
    );
  }



  Widget _buildTodayActivity(bool isDark) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.show_chart, color: isDark ? Colors.white : Colors.black87, size: 22),
              const SizedBox(width: 8),
              Text(
                AppLocalizations.of(context)!.todaysActivity,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: isDark ? Colors.white : Colors.black87),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                margin: const EdgeInsets.only(top: 16, right: 16),
                width: 12, height: 12,
                decoration: const BoxDecoration(color: Colors.greenAccent, shape: BoxShape.circle),
              ),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.green.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.green.withValues(alpha: 0.2)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(AppLocalizations.of(context)!.k1017Am,
                            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: isDark ? Colors.white : Colors.black87),
                          ),
                          const SizedBox(height: 4),
                          Text(AppLocalizations.of(context)!.k1h10m1,
                            style: TextStyle(color: Colors.green.shade400, fontSize: 12, fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                      Icon(Icons.access_time_rounded, color: Colors.green.shade400, size: 20),
                    ],
                  ),
                ),
              ),
            ],
          )
        ],
      ),
    );
  }
}
