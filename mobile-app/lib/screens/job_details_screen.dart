import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:slide_to_act/slide_to_act.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:intl/intl.dart';

import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/services/location_service.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:image_picker/image_picker.dart';
import 'package:technician_alignment/screens/checklist_screen.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:technician_alignment/screens/add_update_screen.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:technician_alignment/services/background_location_service.dart';
import 'package:audioplayers/audioplayers.dart';
import 'package:technician_alignment/services/translation_service.dart';
import 'package:technician_alignment/providers/locale_provider.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/screens/admin/manage_job_screen.dart';

class JobDetailsScreen extends StatefulWidget {
  final Map<String, dynamic> job;

  const JobDetailsScreen({super.key, required this.job});

  @override
  State<JobDetailsScreen> createState() => _JobDetailsScreenState();
}

class _JobDetailsScreenState extends State<JobDetailsScreen> {
  late Map<String, dynamic> _job;
  final ApiService _apiService = ApiService();
  final LocationService _locationService = LocationService();
  final BackgroundLocationService _bgLocationService =
      BackgroundLocationService();
  bool _isLoading = false;
  final AudioPlayer _audioPlayer = AudioPlayer();
  bool _isPlayingInstructions = false;

  @override
  void initState() {
    super.initState();
    _job = widget.job;
    _setupGeoFenceMonitoring();
    _audioPlayer.onPlayerStateChanged.listen((state) {
      if (mounted) {
        if (state == PlayerState.completed || state == PlayerState.stopped) {
          setState(() => _isPlayingInstructions = false);
        }
      }
    });
  }

  @override
  void dispose() {
    _bgLocationService.stopGeoFenceMonitoring();
    _audioPlayer.dispose();
    super.dispose();
  }

  /// Sets up geo-fence monitoring when the job is InProgress.
  void _setupGeoFenceMonitoring() {
    if (_job['state'] == 'InProgress' || _job['state'] == 'OnSite') {
      _startGeoFenceIfPossible();
    }
  }

  Future<void> _toggleTTS(String text) async {
    if (_isPlayingInstructions) {
      await _audioPlayer.stop();
      setState(() => _isPlayingInstructions = false);
    } else {
      setState(() => _isPlayingInstructions = true);
      try {
        String langCode = Localizations.localeOf(context).languageCode;
        if (langCode == 'en') langCode = 'en-US';
        if (langCode == 'hi') langCode = 'hi-IN';
        if (langCode == 'ur') langCode = 'ur-PK';
        
        final translatedText = await TranslationService().getTranslation(text, langCode.split('-')[0]);
        final base64Audio = await ApiService().fetchTTSAudio(translatedText, langCode);
        if (base64Audio != null) {
          final bytes = base64Decode(base64Audio);
          await _audioPlayer.play(BytesSource(bytes));
        } else {
          setState(() => _isPlayingInstructions = false);
        }
      } catch (e) {
        setState(() => _isPlayingInstructions = false);
        debugPrint('TTS Error: $e');
      }
    }
  }

  void _startGeoFenceIfPossible() {
    final outletLat = double.tryParse(_job['outlet']?['lat']?.toString() ?? '');
    final outletLng = double.tryParse(
      (_job['outlet']?['long'] ?? _job['outlet']?['lng'])?.toString() ?? '',
    );
    final radius = double.tryParse(
      _job['outlet']?['geoFenceRadius']?.toString() ?? '',
    );

    if (outletLat != null &&
        outletLng != null &&
        radius != null &&
        radius > 0) {
      _bgLocationService.startGeoFenceMonitoring(
        outletLat: outletLat,
        outletLng: outletLng,
        radiusMeters: radius,
        onBreach: (distance, fenceRadius) {
          if (mounted && _job['state'] == 'InProgress') {
            _onGeoFenceBreach(distance, fenceRadius);
          }
        },
      );
    }
  }

  void _onGeoFenceBreach(double distance, double radius) {
    if (!mounted) return;
    // Auto-show the hold reason dialog
    _showHoldReasonDialog().then((holdData) {
      if (holdData != null && mounted) {
        _updateStatus('OnHold', reason: holdData['reason']);
      }
    });
  }

  Future<void> _updateStatus(
    String newStatus, {
    bool requiresPhoto = false,
    String? otp,
    String? reason,
    String? overdueReason,
  }) async {
    setState(() => _isLoading = true);

    try {
      if (requiresPhoto) {
        final ImagePicker picker = ImagePicker();
        final XFile? image = await picker.pickImage(
          source: ImageSource.camera,
          imageQuality: 70,
        );

        if (image == null) {
          setState(() => _isLoading = false);
          return; // User cancelled
        }

        await _apiService.uploadJobPhoto(_job['id'], image.path);
      }

      final pos = await _locationService.getCurrentLocation();
      double? lat = pos?.latitude;
      double? lng = pos?.longitude;

      // Allow check-in for development/emulators without location
      if (kDebugMode && (lat == null || lng == null) && newStatus == 'OnSite') {
        lat = double.tryParse(_job['outlet']?['lat']?.toString() ?? '') ?? 0.0;
        lng =
            double.tryParse(
              (_job['outlet']?['long'] ?? _job['outlet']?['lng'])?.toString() ??
                  '',
            ) ??
            0.0;
      }

      await _apiService.updateJobStatus(
        _job['id'],
        newStatus,
        lat: lat,
        lng: lng,
        otp: otp,
        reason: reason,
        overdueReason: overdueReason,
      );

      setState(() {
        _job['state'] = newStatus;
        _isLoading = false;
      });

      // Start/stop geo-fence monitoring based on state
      if (newStatus == 'InProgress') {
        _startGeoFenceIfPossible();
      } else if (newStatus != 'OnSite') {
        _bgLocationService.stopGeoFenceMonitoring();
      }

      if (mounted) {
        ErrorHandler.showSuccessToast(context, 'Status updated to $newStatus');
      }
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
      if (e.toString().contains('Invalid state transition') ||
          e.toString().contains('already in terminal state')) {
        _fetchJobDetails();
      }
    }
  }

  Future<void> _fetchJobDetails() async {
    setState(() => _isLoading = true);
    try {
      await TranslationService().clearCache();
      final updated = await _apiService.getJobById(_job['id']);
      setState(() {
        _job = updated['job'] ?? updated;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
    }
  }

  Future<String?> _showOtpDialog(
    String title,
    String description, {
    Future<void> Function()? onResendOtp,
  }) async {
    String? otp;
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return showDialog<String>(
      context: context,
      barrierDismissible: true,
      builder: (context) {
        return Dialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          backgroundColor: isDark
              ? colorScheme.surfaceContainerHighest
              : Colors.white,
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  Icons.security_rounded,
                  size: 48,
                  color: colorScheme.primary,
                ),
                SizedBox(height: 16),
                AiTranslatedText(
                  title,
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 8),
                AiTranslatedText(
                  description,
                  style: TextStyle(
                    fontSize: 14,
                    color: isDark ? Colors.white70 : Colors.black54,
                  ),
                  textAlign: TextAlign.center,
                ),
                SizedBox(height: 24),
                TextField(
                  keyboardType: TextInputType.number,
                  maxLength: 6,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 32,
                    letterSpacing: 16,
                    fontWeight: FontWeight.bold,
                    color: isDark ? Colors.white : Colors.black87,
                  ),
                  decoration: InputDecoration(
                    counterText: "",
                    hintText: "000000",
                    hintStyle: TextStyle(
                      color: isDark ? Colors.white30 : Colors.black26,
                    ),
                    filled: true,
                    fillColor: isDark ? Colors.black26 : Colors.grey.shade100,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide.none,
                    ),
                  ),
                  onChanged: (val) => otp = val,
                ),
                SizedBox(height: 32),
                if (onResendOtp != null) ...[
                  TextButton.icon(
                    onPressed: () async {
                      try {
                        await onResendOtp();
                        if (context.mounted) {
                          ErrorHandler.showSuccessToast(
                            context,
                            AppLocalizations.of(context)!.newOtpRequested,
                          );
                        }
                      } catch (e) {
                        if (context.mounted) {
                          ErrorHandler.showErrorSnackbar(context, e.toString());
                        }
                      }
                    },
                    icon: Icon(Icons.refresh),
                    label: Text(AppLocalizations.of(context)!.requestNewOtp),
                  ),
                  SizedBox(height: 16),
                ],
                Row(
                  children: [
                    Expanded(
                      child: TextButton(
                        onPressed: () => Navigator.of(context).pop(null),
                        style: TextButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: Text(AppLocalizations.of(context)!.cancel),
                      ),
                    ),
                    SizedBox(width: 16),
                    Expanded(
                      child: FilledButton(
                        onPressed: () => Navigator.of(context).pop(otp),
                        style: FilledButton.styleFrom(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: Text(AppLocalizations.of(context)!.submit),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<Map<String, String>?> _showHoldReasonDialog() async {
    final reasonController = TextEditingController();
    String? photoPath;
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return showDialog<Map<String, String>>(
      context: context,
      barrierDismissible: false,
      builder: (context) => StatefulBuilder(
        builder: (context, setStateDialog) {
          return Dialog(
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
            ),
            backgroundColor: isDark
                ? colorScheme.surfaceContainerHighest
                : Colors.white,
            child: Padding(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.pause_circle_outline,
                    size: 48,
                    color: Colors.orange,
                  ),
                  SizedBox(height: 16),
                  Text(AppLocalizations.of(context)!.putJobOnHold,
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                    textAlign: TextAlign.center,
                  ),
                  SizedBox(height: 8),
                  Text(AppLocalizations.of(context)!.pleaseProvideAReasonForPausingThisJobSinceYouAreLeavingTheOutletGeofenceAPhotoIsRequiredForVerification,
                    style: TextStyle(
                      fontSize: 13,
                      color: isDark ? Colors.white70 : Colors.black54,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  SizedBox(height: 20),
                  TextField(
                    controller: reasonController,
                    maxLines: 3,
                    decoration: InputDecoration(
                      labelText: 'Reason (required)',
                      hintText: 'e.g., Going to fetch equipment...',
                      filled: true,
                      fillColor: isDark ? Colors.black26 : Colors.grey.shade100,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    onChanged: (_) => setStateDialog(() {}),
                  ),
                  SizedBox(height: 16),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                      padding: const EdgeInsets.symmetric(
                        vertical: 14,
                        horizontal: 16,
                      ),
                    ),
                    onPressed: () async {
                      final picker = ImagePicker();
                      final image = await picker.pickImage(
                        source: ImageSource.camera,
                        imageQuality: 70,
                      );
                      if (image != null) {
                        setStateDialog(() {
                          photoPath = image.path;
                        });
                        // Upload photo
                        try {
                          await _apiService.uploadJobPhoto(
                            _job['id'],
                            image.path,
                          );
                        } catch (_) {}
                      }
                    },
                    icon: Icon(
                      photoPath != null ? Icons.check_circle : Icons.camera_alt,
                      color: photoPath != null ? Colors.green : null,
                    ),
                    label: AiTranslatedText(
                      photoPath != null
                          ? 'Photo Captured ✓'
                          : 'Capture Photo (required)',
                    ),
                  ),
                  SizedBox(height: 24),
                  Row(
                    children: [
                      Expanded(
                        child: TextButton(
                          onPressed: () => Navigator.of(context).pop(null),
                          style: TextButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: Text(AppLocalizations.of(context)!.cancel),
                        ),
                      ),
                      SizedBox(width: 16),
                      Expanded(
                        child: FilledButton(
                          onPressed:
                              reasonController.text.trim().isNotEmpty &&
                                  photoPath != null
                              ? () => Navigator.of(context).pop({
                                  'reason': reasonController.text.trim(),
                                  if (photoPath != null)
                                    'photoPath': photoPath!,
                                })
                              : null,
                          style: FilledButton.styleFrom(
                            backgroundColor: Colors.orange,
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(12),
                            ),
                          ),
                          child: Text(AppLocalizations.of(context)!.actionPutOnHold,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Future<String?> _showOverdueReasonDialog() async {
    final TextEditingController reasonController = TextEditingController();
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return showDialog<String>(
      context: context,
      barrierDismissible: false,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setStateDialog) {
            return Dialog(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
              backgroundColor: isDark
                  ? colorScheme.surfaceContainerHighest
                  : Colors.white,
              child: Padding(
                padding: const EdgeInsets.all(24.0),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.warning_rounded,
                      size: 48,
                      color: Colors.red,
                    ),
                    SizedBox(height: 16),
                    Text(AppLocalizations.of(context)!.jobIsOverdue,
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 8),
                    Text(AppLocalizations.of(context)!.thisJobExceededItsDeadlinePleaseProvideAMandatoryReasonBeforeCompletingTheWork,
                      style: TextStyle(
                        fontSize: 14,
                        color: isDark ? Colors.white70 : Colors.black54,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 24),
                    TextField(
                      controller: reasonController,
                      maxLines: 3,
                      decoration: InputDecoration(
                        hintText: "Enter reason for delay...",
                        hintStyle: TextStyle(
                          color: isDark ? Colors.white30 : Colors.black26,
                        ),
                        filled: true,
                        fillColor: isDark
                            ? Colors.black26
                            : Colors.grey.shade100,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(12),
                          borderSide: BorderSide.none,
                        ),
                      ),
                      onChanged: (_) => setStateDialog(() {}),
                    ),
                    SizedBox(height: 24),
                    Row(
                      children: [
                        Expanded(
                          child: TextButton(
                            onPressed: () => Navigator.of(context).pop(null),
                            style: TextButton.styleFrom(
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: Text(AppLocalizations.of(context)!.cancel),
                          ),
                        ),
                        SizedBox(width: 16),
                        Expanded(
                          child: FilledButton(
                            onPressed: reasonController.text.trim().isNotEmpty
                                ? () => Navigator.of(
                                    context,
                                  ).pop(reasonController.text.trim())
                                : null,
                            style: FilledButton.styleFrom(
                              backgroundColor: Colors.red,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            child: Text(AppLocalizations.of(context)!.submit,
                              style: TextStyle(fontWeight: FontWeight.bold),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  void _openMap() async {
    final lat = _job['outlet']?['lat'];
    final lng = _job['outlet']?['long'] ?? _job['outlet']?['lng'];
    if (lat == null || lng == null) {
      ErrorHandler.showErrorSnackbar(
        context,
        AppLocalizations.of(context)!.locationNotAvailable,
      );
      return;
    }
    final uri = Uri.parse(
      'https://www.google.com/maps/search/?api=1&query=$lat,$lng',
    );
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched && mounted) {
        ErrorHandler.showErrorSnackbar(
          context,
          AppLocalizations.of(context)!.couldNotLaunchMap,
        );
      }
    } catch (e) {
      if (mounted) {
        ErrorHandler.showErrorSnackbar(
          context,
          AppLocalizations.of(context)!.couldNotLaunchMap,
        );
      }
    }
  }

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(scheme: 'tel', path: phoneNumber);
    try {
      final launched = await launchUrl(launchUri);
      if (!launched && mounted) {
        ErrorHandler.showErrorSnackbar(
          context,
          AppLocalizations.of(context)!.couldNotLaunchPhone,
        );
      }
    } catch (e) {
      if (mounted) {
        ErrorHandler.showErrorSnackbar(
          context,
          AppLocalizations.of(context)!.couldNotLaunchPhone,
        );
      }
    }
  }

  Color _getPriorityColor(String priority, ColorScheme colorScheme) {
    switch (priority) {
      case 'Urgent':
        return Colors.red;
      case 'High':
        return Colors.orange;
      case 'Medium':
        return Colors.amber;
      case 'Low':
        return Colors.green;
      default:
        return colorScheme.primary;
    }
  }

  Widget _buildBottomAction() {
    final state = _job['state'] ?? 'Created';
    final loc = AppLocalizations.of(context)!;
    final colorScheme = Theme.of(context).colorScheme;

    Widget buildSlider(String text, Future<void> Function() onSubmit) {
      final targetLang = Provider.of<LocaleProvider>(context, listen: true).locale?.languageCode ?? 'en';
      return FutureBuilder<String>(
        future: TranslationService().getTranslation(text, targetLang),
        builder: (context, snapshot) {
          final translatedText = snapshot.data ?? text;
          return SlideAction(
            onSubmit: onSubmit,
            innerColor: colorScheme.surface,
            outerColor: colorScheme.primary,
            elevation: 4,
            sliderButtonIcon: Icon(Icons.chevron_right, color: colorScheme.primary),
            text: translatedText,
            textStyle: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: colorScheme.onPrimary,
            ),
            submittedIcon: Icon(Icons.check, color: colorScheme.onPrimary),
          );
        },
      );
    }

    if (state == 'Assigned') {
      return buildSlider(loc.actionAcceptJob, () => _updateStatus('Accepted'));
    } else if (state == 'Accepted') {
      return buildSlider(loc.startJourney, () => _updateStatus('EnRoute'));
    } else if (state == 'EnRoute') {
      return buildSlider(loc.checkIn, () async {
        final otp = await _showOtpDialog(
          loc.checkIn,
          loc.startWorkInstruction,
          onResendOtp: () => _apiService.resendOtp(_job['id']),
        );
        if (otp != null && otp.isNotEmpty) {
          await _updateStatus('OnSite', otp: otp);
        }
      });
    } else if (state == 'OnSite') {
      return buildSlider(loc.startWork, () => _updateStatus('InProgress'));
    } else if (state == 'InProgress') {
      final hasTasks = _job['tasks'] != null && (_job['tasks'] as List).isNotEmpty;
      
      return Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Expanded(
                flex: 1,
                child: OutlinedButton.icon(
                  onPressed: () async {
                    final holdData = await _showHoldReasonDialog();
                    if (holdData != null) {
                      await _updateStatus('OnHold', reason: holdData['reason']);
                    }
                  },
                  icon: Icon(Icons.pause_circle_outline, size: 20),
                  label: AiTranslatedText(
                    loc.actionPutOnHold,
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    side: BorderSide(color: colorScheme.primary, width: 2),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(30),
                    ),
                  ),
                ),
              ),
              if (hasTasks) ...[
                SizedBox(width: 12),
                Expanded(
                  flex: 1,
                  child: FilledButton.tonalIcon(
                    onPressed: () async {
                      await Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => ChecklistScreen(jobId: _job['id']),
                        ),
                      );
                      _fetchJobDetails();
                    },
                    icon: Icon(Icons.checklist_rounded, size: 20),
                    label: Text(AppLocalizations.of(context)!.openChecklist,
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    style: FilledButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(30),
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
          SizedBox(height: 12),
          buildSlider('Finish Work', () async {
            if (_job['isOverdue'] == true && _job['overdueReason'] == null) {
              final overdueReason = await _showOverdueReasonDialog();
              if (overdueReason != null && overdueReason.isNotEmpty) {
                await _updateStatus(
                  'AwaitingConfirmation',
                  overdueReason: overdueReason,
                );
              }
            } else {
              await _updateStatus('AwaitingConfirmation');
            }
          }),
        ],
      );
    } else if (state == 'OnHold') {
      return buildSlider(
        loc.actionResumeWork,
        () => _updateStatus('InProgress'),
      );
    } else if (state == 'AwaitingConfirmation') {
      return buildSlider('Submit Completion OTP', () async {
        final otp = await _showOtpDialog(
          'Enter Completion Code',
          'Ask the outlet manager for the Happy or Unhappy code to complete the job.',
          onResendOtp: () => _apiService.resendOtp(_job['id']),
        );
        if (otp != null && otp.isNotEmpty) {
          await _updateStatus('Completed', otp: otp);
        }
      });
    }

    return SizedBox.shrink();
  }

  Widget _buildSkeletonLoader(ColorScheme colorScheme) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          height: 220,
          width: double.infinity,
          color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  height: 30,
                  width: 200,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                SizedBox(height: 16),
                Container(
                  height: 20,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                SizedBox(height: 8),
                Container(
                  height: 20,
                  width: 150,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
                SizedBox(height: 32),
                Container(
                  height: 80,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
                SizedBox(height: 16),
                Container(
                  height: 80,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(
                      alpha: 0.5,
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _showLogTimeDialog() async {
    final remarksController = TextEditingController();
    final durationController = TextEditingController();
    DateTime selectedStart = DateTime.now().subtract(const Duration(hours: 1));

    await showDialog(
      context: context,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setStateDialog) {
            return AlertDialog(
              title: Text(AppLocalizations.of(context)!.logManualTime),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(AppLocalizations.of(context)!.startTime),
                      subtitle: AiTranslatedText(
                        DateFormat('MMM d, h:mm a').format(selectedStart),
                      ),
                      trailing: Icon(Icons.edit_calendar),
                      onTap: () async {
                        final date = await showDatePicker(
                          context: context,
                          initialDate: selectedStart,
                          firstDate: DateTime.now().subtract(
                            const Duration(days: 30),
                          ),
                          lastDate: DateTime.now(),
                        );
                        if (date != null && context.mounted) {
                          final time = await showTimePicker(
                            context: context,
                            initialTime: TimeOfDay.fromDateTime(selectedStart),
                          );
                          if (time != null) {
                            setStateDialog(() {
                              selectedStart = DateTime(
                                date.year,
                                date.month,
                                date.day,
                                time.hour,
                                time.minute,
                              );
                            });
                          }
                        }
                      },
                    ),
                    SizedBox(height: 16),
                    TextField(
                      controller: durationController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'Duration (Minutes)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    SizedBox(height: 16),
                    TextField(
                      controller: remarksController,
                      decoration: const InputDecoration(
                        labelText: 'Remarks (e.g. Travel Time)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                  ],
                ),
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context),
                  child: Text(AppLocalizations.of(context)!.cancel),
                ),
                FilledButton(
                  onPressed: () async {
                    final mins = int.tryParse(durationController.text);
                    if (mins == null || mins <= 0) return;

                    Navigator.pop(context); // Close dialog
                    setState(() => _isLoading = true);
                    try {
                      await ApiService().addManualTimeEntry(
                        _job['id'],
                        selectedStart,
                        mins,
                        remarksController.text,
                      );
                      if (context.mounted) {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(AppLocalizations.of(context)!.timeLoggedSuccessfully),
                          ),
                        );
                        _fetchJobDetails(); // Refresh job to show new actual duration
                      }
                    } catch (e) {
                      if (context.mounted) {
                        setState(() => _isLoading = false);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: AiTranslatedText(e.toString()),
                            backgroundColor: Colors.red,
                          ),
                        );
                      }
                    }
                  },
                  child: Text(AppLocalizations.of(context)!.save),
                ),
              ],
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final priority = _job['priority'] ?? 'Medium';
    final priorityColor = _getPriorityColor(priority, colorScheme);

    final scheduledStart = _job['scheduledStart'] != null
        ? DateFormat(
            'MMM d, yyyy',
          ).format(DateTime.parse(_job['scheduledStart']).toLocal())
        : '';

    final scheduledTime = _job['scheduledStart'] != null
        ? DateFormat(
            'h:mm a',
          ).format(DateTime.parse(_job['scheduledStart']).toLocal())
        : '';

    DateTime? scheduledEndDate = _job['scheduledEnd'] != null
        ? DateTime.parse(_job['scheduledEnd']).toLocal()
        : null;
        
    if (_job['scheduledDuration'] != null && _job['scheduledStart'] != null) {
      final durationMins = int.tryParse(_job['scheduledDuration'].toString());
      if (durationMins != null && durationMins > 0) {
        scheduledEndDate = DateTime.parse(_job['scheduledStart']).toLocal().add(Duration(minutes: durationMins));
      }
    }

    final scheduledEnd = scheduledEndDate != null
        ? DateFormat('h:mm a').format(scheduledEndDate)
        : '';
    final bool isOverdue =
        scheduledEndDate != null &&
        scheduledEndDate.isBefore(DateTime.now()) &&
        [
          'InProgress',
          'OnSite',
          'EnRoute',
          'Accepted',
          'Assigned',
        ].contains(_job['state']);

    final timeText = scheduledEnd.isNotEmpty && scheduledEnd != scheduledTime
        ? '$scheduledTime - $scheduledEnd'
        : scheduledTime;

    final outlet = _job['outlet'] ?? {};
    final address = [
      outlet['address'],
      outlet['city'],
      outlet['state'],
      outlet['pincode'],
    ].where((e) => e != null && e.toString().trim().isNotEmpty).join(', ');

    return Scaffold(
      backgroundColor: colorScheme.surface,
      body: _isLoading
          ? _buildSkeletonLoader(colorScheme)
          : CustomScrollView(
              slivers: [
                // Immersive Header
                SliverAppBar(
                  expandedHeight: 220,
                  pinned: true,
                  backgroundColor: colorScheme.primary,
                  iconTheme: IconThemeData(color: Colors.white),
                  actions: [
                    IconButton(
                      icon: Icon(Icons.refresh, color: Colors.white),
                      tooltip: 'Refresh',
                      onPressed: _fetchJobDetails,
                    ),
                    if (_job['state'] != 'Completed')
                      IconButton(
                        icon: Icon(Icons.add_comment_rounded, color: Colors.white),
                        tooltip: 'Add Update',
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) =>
                                  AddUpdateScreen(jobId: _job['id']),
                            ),
                          );
                        },
                      ),
                    Builder(
                      builder: (context) {
                        final user = Provider.of<AuthProvider>(context, listen: false).user;
                        final role = user?['role'];
                        final canManage = ['Admin', 'SubAdmin', 'Operation'].contains(role);
                        if (canManage && _job['state'] != 'Completed' && _job['state'] != 'Cancelled') {
                          return IconButton(
                            icon: Icon(Icons.edit_document, color: Colors.white),
                            tooltip: 'Manage Job',
                            onPressed: () async {
                              final updated = await Navigator.of(context).push(
                                MaterialPageRoute(
                                  builder: (_) => ManageJobScreen(job: _job),
                                ),
                              );
                              if (updated == true) {
                                _fetchJobDetails();
                              }
                            },
                          );
                        }
                        return const SizedBox.shrink();
                      },
                    ),
                    IconButton(
                      icon: Icon(Icons.timer, color: Colors.white),
                      tooltip: 'Log Time',
                      onPressed: _showLogTimeDialog,
                    ),
                  ],
                  flexibleSpace: FlexibleSpaceBar(
                    background: Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: [
                            colorScheme.primary,
                            colorScheme.tertiary,
                          ],
                        ),
                      ),
                      child: SafeArea(
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(24, 60, 24, 24),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.end,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 12,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.black26,
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.info_outline,
                                          size: 14,
                                          color: Colors.white,
                                        ),
                                        SizedBox(width: 6),
                                        AiTranslatedText(
                                          Formatters.formatJobState(
                                            context,
                                            _job['state'],
                                          ),
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontWeight: FontWeight.bold,
                                            fontSize: 12,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 12,
                                      vertical: 6,
                                    ),
                                    decoration: BoxDecoration(
                                      color: priorityColor.withValues(
                                        alpha: 0.9,
                                      ),
                                      borderRadius: BorderRadius.circular(12),
                                      boxShadow: [
                                        BoxShadow(
                                          color: priorityColor.withValues(
                                            alpha: 0.5,
                                          ),
                                          blurRadius: 8,
                                          offset: const Offset(0, 2),
                                        ),
                                      ],
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          Icons.flag_rounded,
                                          size: 14,
                                          color: Colors.white,
                                        ),
                                        SizedBox(width: 6),
                                        AiTranslatedText(
                                          '$priority',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontWeight: FontWeight.bold,
                                            fontSize: 12,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              SizedBox(height: 16),
                              AiTranslatedText(
                                _job['jobType']?['name'] ??
                                    AppLocalizations.of(context)!.generalJob,
                                style: const TextStyle(
                                  fontSize: 28,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                  height: 1.2,
                                ),
                              ),
                              // External ticket reference
                              if (_job['externalTicketNo'] != null) ...[
                                SizedBox(height: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 10,
                                    vertical: 5,
                                  ),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withValues(alpha: 0.2),
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(
                                      color: Colors.white.withValues(
                                        alpha: 0.3,
                                      ),
                                    ),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(
                                        Icons.confirmation_number_outlined,
                                        size: 14,
                                        color: Colors.white70,
                                      ),
                                      SizedBox(width: 6),
                                      AiTranslatedText(
                                        _job['externalTicketNo'],
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontWeight: FontWeight.w600,
                                          fontSize: 12,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),

                // Body Content
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (isOverdue) ...[
                          Container(
                            margin: const EdgeInsets.only(bottom: 24),
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.red.shade50,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: Colors.red.shade200),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  Icons.error_outline_rounded,
                                  color: Colors.red.shade700,
                                  size: 28,
                                ),
                                SizedBox(width: 16),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(AppLocalizations.of(context)!.actionRequiredOverdue,
                                        style: TextStyle(
                                          color: Colors.red.shade900,
                                          fontWeight: FontWeight.bold,
                                          fontSize: 16,
                                        ),
                                      ),
                                      SizedBox(height: 4),
                                      Text(AppLocalizations.of(context)!.thisJobIsPastItsScheduledDeadlinePleaseCompleteItAsSoonAsPossible,
                                        style: TextStyle(
                                          color: Colors.red.shade800,
                                          fontSize: 13,
                                          height: 1.4,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                        // Schedule Block
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: colorScheme.primaryContainer.withValues(
                                  alpha: 0.5,
                                ),
                                borderRadius: BorderRadius.circular(16),
                              ),
                              child: Icon(
                                Icons.calendar_month_rounded,
                                color: colorScheme.primary,
                                size: 28,
                              ),
                            ),
                            SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  AiTranslatedText(
                                    scheduledStart,
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleLarge
                                        ?.copyWith(
                                          fontWeight: FontWeight.bold,
                                          color: colorScheme.onSurface,
                                        ),
                                  ),
                                  if (timeText.isNotEmpty)
                                    AiTranslatedText(
                                      timeText,
                                      style: TextStyle(
                                        color: colorScheme.primary,
                                        fontWeight: FontWeight.w600,
                                        fontSize: 15,
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        SizedBox(height: 32),

                        // Outlet Glass Card
                        Row(
                          children: [
                            Text(AppLocalizations.of(context)!.outletDetails,
                              style: Theme.of(context).textTheme.titleMedium
                                  ?.copyWith(fontWeight: FontWeight.bold),
                            ),
                            const Spacer(),
                          ],
                        ),
                        SizedBox(height: 12),
                        Container(
                              decoration: BoxDecoration(
                                color: isDark
                                    ? colorScheme.surfaceContainerHighest
                                          .withValues(alpha: 0.5)
                                    : Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                  color: colorScheme.outlineVariant.withValues(
                                    alpha: 0.2,
                                  ),
                                ),
                                boxShadow: isDark
                                    ? []
                                    : [
                                        BoxShadow(
                                          color: colorScheme.shadow.withValues(
                                            alpha: 0.05,
                                          ),
                                          blurRadius: 16,
                                          offset: const Offset(0, 4),
                                        ),
                                      ],
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Padding(
                                    padding: const EdgeInsets.all(20),
                                    child: Row(
                                      children: [
                                        CircleAvatar(
                                          radius: 24,
                                          backgroundColor:
                                              colorScheme.tertiaryContainer,
                                          child: Icon(
                                            Icons.storefront_rounded,
                                            color: colorScheme.tertiary,
                                          ),
                                        ),
                                        SizedBox(width: 16),
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              AiTranslatedText(
                                                outlet['name'] ??
                                                    AppLocalizations.of(
                                                      context,
                                                    )!.unknownOutlet,
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 18,
                                                ),
                                              ),
                                              if (outlet['code'] != null)
                                                AiTranslatedText(
                                                  '${AppLocalizations.of(context)!.code}: ${outlet['code']}',
                                                  style: TextStyle(
                                                    color: colorScheme
                                                        .onSurfaceVariant,
                                                    fontSize: 13,
                                                  ),
                                                ),
                                            ],
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                  Divider(
                                    height: 1,
                                    color: colorScheme.outlineVariant
                                        .withValues(alpha: 0.2),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.all(20),
                                    child: Row(
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Icon(
                                          Icons.location_on_rounded,
                                          size: 20,
                                          color: colorScheme.onSurfaceVariant,
                                        ),
                                        SizedBox(width: 16),
                                        Expanded(
                                          child: AiTranslatedText(
                                            (address.isNotEmpty
                                                ? address
                                                : AppLocalizations.of(
                                                    context,
                                                  )!.noAddressProvided),
                                            style: TextStyle(
                                              color:
                                                  colorScheme.onSurfaceVariant,
                                              fontSize: 14,
                                              height: 1.5,
                                            ),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),

                                  if (outlet['contactPerson'] != null ||
                                      outlet['primaryPhone'] != null)
                                    Container(
                                      padding: const EdgeInsets.all(20),
                                      decoration: BoxDecoration(
                                        color: colorScheme.primaryContainer
                                            .withValues(alpha: 0.2),
                                        borderRadius:
                                            const BorderRadius.vertical(
                                              bottom: Radius.circular(24),
                                            ),
                                      ),
                                      child: Column(
                                        children: [
                                          if (outlet['contactPerson'] != null)
                                            Row(
                                              children: [
                                                Icon(
                                                  Icons.person_rounded,
                                                  size: 20,
                                                  color: colorScheme.primary,
                                                ),
                                                SizedBox(width: 16),
                                                Expanded(
                                                  child: AiTranslatedText(
                                                    outlet['contactPerson'],
                                                    style: TextStyle(
                                                      color:
                                                          colorScheme.onSurface,
                                                      fontSize: 15,
                                                      fontWeight:
                                                          FontWeight.w600,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                          if (outlet['contactPerson'] != null &&
                                              outlet['primaryPhone'] != null)
                                            SizedBox(height: 12),
                                          if (outlet['primaryPhone'] != null)
                                            Row(
                                              children: [
                                                Icon(
                                                  Icons.phone_in_talk_rounded,
                                                  size: 20,
                                                  color: colorScheme.primary,
                                                ),
                                                SizedBox(width: 16),
                                                Expanded(
                                                  child: AiTranslatedText(
                                                    outlet['primaryPhone'],
                                                    style: TextStyle(
                                                      color:
                                                          colorScheme.primary,
                                                      fontSize: 16,
                                                      fontWeight:
                                                          FontWeight.bold,
                                                    ),
                                                  ),
                                                ),
                                                FilledButton.icon(
                                                  onPressed: () =>
                                                      _makePhoneCall(
                                                        outlet['primaryPhone'],
                                                      ),
                                                  icon: Icon(
                                                    Icons.call,
                                                    size: 16,
                                                  ),
                                                  label: Text(AppLocalizations.of(context)!.call),
                                                  style: FilledButton.styleFrom(
                                                    shape: RoundedRectangleBorder(
                                                      borderRadius:
                                                          BorderRadius.circular(
                                                            12,
                                                          ),
                                                    ),
                                                    padding:
                                                        const EdgeInsets.symmetric(
                                                          horizontal: 16,
                                                        ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                        ],
                                      ),
                                    ),
                                ],
                              ),
                            )
                            .animate()
                            .fadeIn(duration: 400.ms, delay: 100.ms)
                            .slideY(begin: 0.1),
                        SizedBox(height: 32),

                        // Map Container
                        if (outlet['lat'] != null &&
                            (outlet['long'] != null ||
                                outlet['lng'] != null)) ...[
                          Text(AppLocalizations.of(context)!.location,
                            style: Theme.of(context).textTheme.titleMedium
                                ?.copyWith(fontWeight: FontWeight.bold),
                          ),
                          SizedBox(height: 12),
                          Container(
                            height: 220,
                            width: double.infinity,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: colorScheme.primary.withValues(
                                  alpha: 0.2,
                                ),
                                width: 2,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: colorScheme.primary.withValues(
                                    alpha: 0.1,
                                  ),
                                  blurRadius: 20,
                                  offset: const Offset(0, 8),
                                ),
                              ],
                            ),
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(22),
                              child: Stack(
                                children: [
                                  IgnorePointer(
                                    child: FlutterMap(
                                      options: MapOptions(
                                        initialCenter: LatLng(
                                          double.tryParse(
                                                outlet['lat']?.toString() ?? '',
                                              ) ??
                                              0.0,
                                          double.tryParse(
                                                (outlet['long'] ??
                                                            outlet['lng'])
                                                        ?.toString() ??
                                                    '',
                                              ) ??
                                              0.0,
                                        ),
                                        initialZoom: 15.0,
                                      ),
                                      children: [
                                        TileLayer(
                                          urlTemplate:
                                              'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                                          userAgentPackageName:
                                              'com.example.technician_alignment',
                                        ),
                                        MarkerLayer(
                                          markers: [
                                            Marker(
                                              point: LatLng(
                                                double.tryParse(
                                                      outlet['lat']
                                                              ?.toString() ??
                                                          '',
                                                    ) ??
                                                    0.0,
                                                double.tryParse(
                                                      (outlet['long'] ??
                                                                  outlet['lng'])
                                                              ?.toString() ??
                                                          '',
                                                    ) ??
                                                    0.0,
                                              ),
                                              width: 48,
                                              height: 48,
                                              child: Icon(
                                                Icons.location_on,
                                                size: 48,
                                                color: Colors.red,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                  Positioned(
                                    bottom: 16,
                                    right: 16,
                                    left: 16,
                                    child: FilledButton.tonalIcon(
                                      icon: Icon(
                                        Icons.navigation_rounded,
                                      ),
                                      label: AiTranslatedText(
                                        AppLocalizations.of(
                                          context,
                                        )!.navigateToOutlet,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                      style: FilledButton.styleFrom(
                                        padding: const EdgeInsets.symmetric(
                                          vertical: 16,
                                        ),
                                        shape: RoundedRectangleBorder(
                                          borderRadius: BorderRadius.circular(
                                            16,
                                          ),
                                        ),
                                      ),
                                      onPressed: _openMap,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          SizedBox(height: 32),
                        ],

                        // Instructions
                        Row(
                          children: [
                            Icon(
                              Icons.assignment_outlined,
                              color: colorScheme.primary,
                            ),
                            SizedBox(width: 12),
                            Text(AppLocalizations.of(context)!.instructions,
                              style: Theme.of(context).textTheme.titleLarge
                                  ?.copyWith(fontWeight: FontWeight.bold),
                            ),
                            const Spacer(),
                            IconButton(
                              icon: Icon(
                                _isPlayingInstructions ? Icons.stop_circle_rounded : Icons.volume_up_rounded,
                                color: colorScheme.primary,
                              ),
                              onPressed: () {
                                final text = _job['description'] ?? AppLocalizations.of(context)!.noInstructionsProvided;
                                _toggleTTS(text);
                              },
                              tooltip: _isPlayingInstructions ? 'Stop listening' : 'Listen to instructions',
                            ),
                          ],
                        ),
                        SizedBox(height: 16),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(24),
                          decoration: BoxDecoration(
                            color: colorScheme.surfaceContainerHighest
                                .withValues(alpha: 0.3),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: colorScheme.outlineVariant.withValues(
                                alpha: 0.3,
                              ),
                            ),
                          ),
                          child: AiTranslatedText(
                            _job['description'] ??
                                AppLocalizations.of(
                                  context,
                                )!.noInstructionsProvided,
                            style: TextStyle(
                              color: colorScheme.onSurface,
                              height: 1.6,
                              fontSize: 15,
                            ),
                          ),
                        ),
                        if (_job['tasks'] != null &&
                            (_job['tasks'] as List).isNotEmpty) ...[
                          SizedBox(height: 32),
                          Text(AppLocalizations.of(context)!.taskProgress,
                            style: Theme.of(context).textTheme.titleMedium
                                ?.copyWith(fontWeight: FontWeight.bold),
                          ),
                          SizedBox(height: 12),
                          Container(
                            padding: const EdgeInsets.all(20),
                            decoration: BoxDecoration(
                              color: colorScheme.surfaceContainerHighest
                                  .withAlpha(50),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: colorScheme.outlineVariant.withAlpha(50),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.spaceBetween,
                                  children: [
                                    AiTranslatedText(
                                      '${(_job['tasks'] as List).where((t) => t['status'] == 'completed').length} of ${(_job['tasks'] as List).length} completed',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 16,
                                      ),
                                    ),
                                    AiTranslatedText(
                                      '${(((_job['tasks'] as List).where((t) => t['status'] == 'completed').length / (_job['tasks'] as List).length) * 100).toInt()}%',
                                      style: TextStyle(
                                        color: colorScheme.primary,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),
                                SizedBox(height: 12),
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(4),
                                  child: LinearProgressIndicator(
                                    value:
                                        (_job['tasks'] as List)
                                            .where(
                                              (t) => t['status'] == 'completed',
                                            )
                                            .length /
                                        (_job['tasks'] as List).length,
                                    minHeight: 8,
                                    backgroundColor: colorScheme.primary
                                        .withAlpha(20),
                                    valueColor: AlwaysStoppedAnimation<Color>(
                                      colorScheme.primary,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],

                        SizedBox(
                          height: 180,
                        ), // Extra padding for floating action buttons
                      ].animate(interval: 50.ms).fade(duration: 400.ms).slideY(begin: 0.1, curve: Curves.easeOutQuart),
                    ),
                  ),
                ),
              ],
            ),
      bottomNavigationBar:
          _job['state'] != 'Completed' && _job['state'] != 'QRIssued'
          ? Container(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
              decoration: BoxDecoration(
                color: colorScheme.surface,
                boxShadow: [
                  BoxShadow(
                    color: colorScheme.shadow.withValues(alpha: 0.1),
                    blurRadius: 10,
                    offset: const Offset(0, -5),
                  ),
                ],
              ),
              child: SafeArea(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _buildBottomAction(),
                  ],
                ),
              ),
            )
          : null,
    );
  }
}
