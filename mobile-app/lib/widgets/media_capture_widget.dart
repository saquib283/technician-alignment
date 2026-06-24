import 'dart:io';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:image_picker/image_picker.dart';
import 'package:record/record.dart';
import 'package:path_provider/path_provider.dart';
import 'package:video_player/video_player.dart';
import 'package:intl/intl.dart';
import '../utils/error_handler.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

/// Unified media capture widget for checklist items.
/// Supports: Photo, Video, Audio recording.
class MediaCaptureWidget extends StatefulWidget {
  final String jobId;
  final String checklistItemId;
  final String label;
  final List<String> allowedTypes; // ['photo', 'video', 'audio']
  final Function(String filePath, String mediaType) onMediaCaptured;

  const MediaCaptureWidget({
    super.key,
    required this.jobId,
    required this.checklistItemId,
    required this.label,
    this.allowedTypes = const ['photo', 'video', 'audio'],
    required this.onMediaCaptured,
  });

  @override
  State<MediaCaptureWidget> createState() => _MediaCaptureWidgetState();
}

class _MediaCaptureWidgetState extends State<MediaCaptureWidget> {
  final ImagePicker _imagePicker = ImagePicker();
  final AudioRecorder _audioRecorder = AudioRecorder();

  bool _isRecordingAudio = false;
  int _recordingSeconds = 0;
  VideoPlayerController? _videoController;

  final List<_CapturedMedia> _capturedMedia = [];

  @override
  void dispose() {
    _videoController?.dispose();
    _audioRecorder.dispose();
    super.dispose();
  }

  Future<void> _capturePhoto() async {
    final XFile? image = await _imagePicker.pickImage(
      source: ImageSource.camera,
      maxWidth: 1920,
      maxHeight: 1080,
      imageQuality: 85,
    );

    if (image != null) {
      setState(() {
        _capturedMedia.add(_CapturedMedia(
          path: image.path,
          type: 'photo',
          timestamp: DateTime.now(),
        ));
      });
      widget.onMediaCaptured(image.path, 'photo');
    }
  }

  Future<void> _captureVideo() async {
    final XFile? video = await _imagePicker.pickVideo(
      source: ImageSource.camera,
      maxDuration: const Duration(minutes: 5),
    );

    if (video != null) {
      setState(() {
        _capturedMedia.add(_CapturedMedia(
          path: video.path,
          type: 'video',
          timestamp: DateTime.now(),
        ));
      });
      widget.onMediaCaptured(video.path, 'video');
    }
  }

  Future<void> _toggleAudioRecording() async {
    if (_isRecordingAudio) {
      // Stop recording
      final path = await _audioRecorder.stop();
      setState(() {
        _isRecordingAudio = false;
        _recordingSeconds = 0;
        if (path != null) {
          _capturedMedia.add(_CapturedMedia(
            path: path,
            type: 'audio',
            timestamp: DateTime.now(),
          ));
        }
      });
      if (path != null) {
        widget.onMediaCaptured(path, 'audio');
      }
    } else {
      // Check permission
      if (await _audioRecorder.hasPermission()) {
        final dir = await getApplicationDocumentsDirectory();
        final filePath =
            '${dir.path}/audio_${widget.checklistItemId}_${DateTime.now().millisecondsSinceEpoch}.m4a';

        await _audioRecorder.start(
          const RecordConfig(encoder: AudioEncoder.aacLc),
          path: filePath,
        );

        setState(() => _isRecordingAudio = true);

        // Update timer
        _startRecordingTimer();
      } else {
        if (mounted) {
          ErrorHandler.showErrorSnackbar(
            context,
            'Microphone permission is required for audio recording'
          );
        }
      }
    }
  }

  void _startRecordingTimer() {
    Future.doWhile(() async {
      await Future.delayed(const Duration(seconds: 1));
      if (!_isRecordingAudio || !mounted) return false;
      setState(() => _recordingSeconds++);
      return true;
    });
  }

  Future<void> _previewVideo(String path) async {
    _videoController?.dispose();
    _videoController = VideoPlayerController.file(File(path));
    await _videoController!.initialize();

    if (!mounted) return;

    showDialog(
      context: context,
      builder: (ctx) => Dialog(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AspectRatio(
              aspectRatio: _videoController!.value.aspectRatio,
              child: VideoPlayer(_videoController!),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton(
                  icon: Icon(
                    _videoController!.value.isPlaying ? Icons.pause : Icons.play_arrow,
                  ),
                  onPressed: () {
                    if (_videoController!.value.isPlaying) {
                      _videoController!.pause();
                    } else {
                      _videoController!.play();
                    }
                  },
                ),
                TextButton(
                  onPressed: () => Navigator.pop(ctx),
                  child: Text(AppLocalizations.of(context)!.close),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  String _formatDuration(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Card(
      margin: const EdgeInsets.symmetric(vertical: 6),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AiTranslatedText(widget.label, style: GoogleFonts.inter(fontWeight: FontWeight.w600, fontSize: 14)),
            const SizedBox(height: 10),

            // Capture buttons
            Row(
              children: [
                if (widget.allowedTypes.contains('photo'))
                  _ActionButton(
                    icon: Icons.camera_alt_rounded,
                    label: 'Photo',
                    color: colorScheme.primary,
                    onTap: _capturePhoto,
                  ),
                if (widget.allowedTypes.contains('video'))
                  _ActionButton(
                    icon: Icons.videocam_rounded,
                    label: 'Video',
                    color: Colors.deepOrange,
                    onTap: _captureVideo,
                  ),
                if (widget.allowedTypes.contains('audio'))
                  _ActionButton(
                    icon: _isRecordingAudio ? Icons.stop_circle : Icons.mic_rounded,
                    label: _isRecordingAudio
                        ? _formatDuration(_recordingSeconds)
                        : 'Audio',
                    color: _isRecordingAudio ? Colors.red : Colors.teal,
                    onTap: _toggleAudioRecording,
                    isActive: _isRecordingAudio,
                  ),
              ],
            ),

            // Captured media thumbnails
            if (_capturedMedia.isNotEmpty) ...[
              const SizedBox(height: 10),
              const Divider(),
              AiTranslatedText(
                'Captured (${_capturedMedia.length})',
                style: GoogleFonts.inter(fontSize: 12, color: Colors.grey[600]),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 72,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _capturedMedia.length,
                  separatorBuilder: (context, index) => const SizedBox(width: 8),
                  itemBuilder: (context, index) {
                    final media = _capturedMedia[index];
                    return _MediaThumbnail(
                      media: media,
                      onTap: () {
                        if (media.type == 'photo') {
                          // Show full-screen image
                          showDialog(
                            context: context,
                            builder: (_) => Dialog(
                              child: Image.file(File(media.path), fit: BoxFit.contain),
                            ),
                          );
                        } else if (media.type == 'video') {
                          _previewVideo(media.path);
                        }
                      },
                      onRemove: () {
                        setState(() => _capturedMedia.removeAt(index));
                      },
                    );
                  },
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// ─── Supporting Widgets ────────────────────────────────────

class _CapturedMedia {
  final String path;
  final String type; // 'photo', 'video', 'audio'
  final DateTime timestamp;

  _CapturedMedia({required this.path, required this.type, required this.timestamp});
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
  final bool isActive;

  const _ActionButton({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
    this.isActive = false,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: Material(
          color: isActive ? color.withAlpha(30) : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(12),
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 12),
              decoration: BoxDecoration(
                border: Border.all(
                  color: isActive ? color : Colors.grey.shade300,
                  width: isActive ? 2 : 1,
                ),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                children: [
                  Icon(icon, color: color, size: 28),
                  const SizedBox(height: 4),
                  AiTranslatedText(
                    label,
                    style: GoogleFonts.inter(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      color: color,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _MediaThumbnail extends StatelessWidget {
  final _CapturedMedia media;
  final VoidCallback onTap;
  final VoidCallback onRemove;

  const _MediaThumbnail({
    required this.media,
    required this.onTap,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        children: [
          Container(
            width: 72,
            height: 72,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              color: Colors.grey.shade200,
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: media.type == 'photo'
                  ? Image.file(File(media.path), fit: BoxFit.cover)
                  : Center(
                      child: Icon(
                        media.type == 'video' ? Icons.videocam : Icons.audiotrack,
                        color: Colors.grey.shade600,
                        size: 28,
                      ),
                    ),
            ),
          ),
          Positioned(
            top: -4,
            right: -4,
            child: GestureDetector(
              onTap: onRemove,
              child: Container(
                padding: const EdgeInsets.all(2),
                decoration: const BoxDecoration(
                  color: Colors.red,
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.close, size: 14, color: Colors.white),
              ),
            ),
          ),
          Positioned(
            bottom: 2,
            left: 2,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
              decoration: BoxDecoration(
                color: Colors.black54,
                borderRadius: BorderRadius.circular(4),
              ),
              child: AiTranslatedText(
                DateFormat('HH:mm').format(media.timestamp),
                style: GoogleFonts.inter(color: Colors.white, fontSize: 9),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
