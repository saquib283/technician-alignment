import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:image_picker/image_picker.dart';
import 'package:technician_alignment/services/checklist_service.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class ChecklistScreen extends StatefulWidget {
  final String jobId;

  const ChecklistScreen({super.key, required this.jobId});

  @override
  State<ChecklistScreen> createState() => _ChecklistScreenState();
}

class _ChecklistScreenState extends State<ChecklistScreen> {
  final ChecklistService _checklistService = ChecklistService();
  final ApiService _apiService = ApiService();

  bool _isLoading = true;
  List<dynamic> _items = [];
  Map<String, dynamic> _responses = {};
  Map<String, dynamic>? _jobInfo;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadChecklist();
  }

  Future<void> _loadChecklist() async {
    try {
      final data = await _checklistService.getChecklist(widget.jobId);
      
      List<dynamic> responsesList = [];
      if (data['responses'] != null) {
        responsesList = data['responses'] as List<dynamic>;
      }
      
      final respMap = <String, dynamic>{};
      for (var r in responsesList) {
        if (r['checklistItemId'] != null) {
          respMap[r['checklistItemId']] = r;
        }
      }

      if (mounted) {
        setState(() {
          _jobInfo = data['jobInfo'] as Map<String, dynamic>?;
          _items = (data['items'] as List<dynamic>?) ?? [];
          _responses = respMap;
          _isLoading = false;
        });
      }
    } catch (e, st) {
      if (mounted) {
        setState(() {
          _error = 'Error loading checklist data: $e\n$st';
          _isLoading = false;
        });
        ErrorHandler.handleJobError(context, e);
      }
    }
  }

  Future<void> _submitResponse(String itemId, {String? value, String status = 'completed', String? mediaUrl}) async {
    try {
      await _checklistService.submitResponse(widget.jobId, itemId, value: value, status: status, mediaUrl: mediaUrl);
      final data = await _checklistService.getChecklist(widget.jobId);
      final responsesList = data['responses'] as List<dynamic>;
      final respMap = <String, dynamic>{};
      for (var r in responsesList) {
        respMap[r['checklistItemId']] = r;
      }
      if (mounted) {
        setState(() {
          _responses = respMap;
        });
      }
    } catch (e) {
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
    }
  }

  Future<void> _takePhoto(String itemId, {ImageSource source = ImageSource.camera}) async {
    final picker = ImagePicker();
    final image = await picker.pickImage(source: source, imageQuality: 70);
    if (image == null) return;

    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.uploadingPhoto)));
    }

    try {
      final url = await _apiService.uploadJobPhoto(widget.jobId, image.path);
      await _submitResponse(itemId, mediaUrl: url);
      if (mounted) {
        ErrorHandler.showSuccessToast(context, AppLocalizations.of(context)!.photoSaved);
      }
    } catch (e) {
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
    }
  }

  Future<void> _showSkipDialog(String id, bool requiresPhoto) async {
    final reasonController = TextEditingController();
    String? mediaUrl;
    
    // STT variables
    final stt.SpeechToText _speech = stt.SpeechToText();
    bool _isListening = false;
    bool _isRefining = false;
    
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      elevation: 0,
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final isDark = Theme.of(context).brightness == Brightness.dark;
            final colorScheme = Theme.of(context).colorScheme;

            return Container(
              padding: EdgeInsets.fromLTRB(24, 24, 24, MediaQuery.of(context).viewInsets.bottom + 24),
              decoration: BoxDecoration(
                color: isDark ? colorScheme.surface : Colors.white,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
                boxShadow: [
                  BoxShadow(color: Colors.black.withValues(alpha: 0.1), blurRadius: 20, offset: const Offset(0, -5)),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Drag handle
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: 24),
                      decoration: BoxDecoration(
                        color: colorScheme.onSurfaceVariant.withValues(alpha: 0.4),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  
                  // Title Row
                  Row(
                    children: [
                      const Icon(Icons.warning_amber_rounded, color: Colors.orange, size: 28),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(AppLocalizations.of(context)!.cannotComplete, 
                          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Text(AppLocalizations.of(context)!.provideReason,
                    style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 15),
                  ),
                  const SizedBox(height: 24),
                  
                  // Text Field
                  Stack(
                    alignment: Alignment.center,
                    children: [
                      TextField(
                        controller: reasonController,
                        decoration: InputDecoration(
                          hintText: AppLocalizations.of(context)!.reason,
                          hintStyle: TextStyle(color: colorScheme.onSurfaceVariant.withValues(alpha: 0.6)),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                            borderSide: BorderSide(color: colorScheme.outlineVariant),
                          ),
                          enabledBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                            borderSide: BorderSide(color: colorScheme.outlineVariant),
                          ),
                          focusedBorder: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(16),
                            borderSide: BorderSide(color: colorScheme.primary, width: 1.5),
                          ),
                          contentPadding: const EdgeInsets.all(16),
                          filled: true,
                          fillColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.1) : Colors.transparent,
                          suffixIcon: IconButton(
                            icon: Icon(
                              _isListening ? Icons.mic : Icons.mic_none,
                              color: _isListening ? Colors.red : colorScheme.primary,
                            ),
                            onPressed: () async {
                              if (_isListening) {
                                setModalState(() => _isListening = false);
                                _speech.stop();
                              } else {
                                bool available = await _speech.initialize(
                                  onStatus: (status) {
                                    if (status == 'done' || status == 'notListening') {
                                      if (_isListening) {
                                        setModalState(() {
                                          _isListening = false;
                                          _isRefining = true;
                                        });
                                        // Trigger AI refinement
                                        if (reasonController.text.isNotEmpty) {
                                          _apiService.refineSpeechText(reasonController.text).then((refined) {
                                            setModalState(() {
                                              reasonController.text = refined;
                                              _isRefining = false;
                                            });
                                          }).catchError((e) {
                                            setModalState(() => _isRefining = false);
                                            if (!context.mounted) return;
                                            ErrorHandler.showErrorSnackbar(context, 'Failed to refine text');
                                          });
                                        } else {
                                          setModalState(() => _isRefining = false);
                                        }
                                      }
                                    }
                                  },
                                  onError: (errorNotification) {
                                    setModalState(() => _isListening = false);
                                    if (!context.mounted) return;
                                    ErrorHandler.showErrorSnackbar(context, 'STT Error: ${errorNotification.errorMsg}');
                                  },
                                );
                                if (available) {
                                  setModalState(() => _isListening = true);
                                  _speech.listen(
                                    onResult: (result) {
                                      setModalState(() {
                                        reasonController.text = result.recognizedWords;
                                      });
                                    },
                                    listenOptions: stt.SpeechListenOptions(listenFor: const Duration(seconds: 30)),
                                  );
                                } else {
                                  if (!context.mounted) return;
                                  ErrorHandler.showErrorSnackbar(context, 'Speech recognition not available');
                                }
                              }
                            },
                          ),
                        ),
                        maxLines: 3,
                        onChanged: (val) => setModalState(() {}),
                        readOnly: _isListening || _isRefining,
                      ),
                      if (_isRefining)
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: colorScheme.surface.withValues(alpha: 0.8),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)),
                              const SizedBox(width: 12),
                              Text(AppLocalizations.of(context)!.refiningWithAi, style: TextStyle(color: colorScheme.primary, fontWeight: FontWeight.bold)),
                            ],
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  
                  // Photo Upload
                  if (requiresPhoto) ...[
                    Row(
                      children: [
                        const Icon(Icons.photo_camera_back, size: 18, color: Colors.redAccent),
                        const SizedBox(width: 8),
                        Text(AppLocalizations.of(context)!.photoProofRequired, 
                          style: const TextStyle(fontWeight: FontWeight.w600, color: Colors.redAccent, fontSize: 14),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    if (mediaUrl != null) 
                      Stack(
                        alignment: Alignment.topRight,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(16), 
                            child: Image.network(mediaUrl!, height: 140, width: double.infinity, fit: BoxFit.cover),
                          ),
                          Container(
                            margin: const EdgeInsets.all(8),
                            padding: const EdgeInsets.all(6),
                            decoration: const BoxDecoration(color: Colors.green, shape: BoxShape.circle),
                            child: const Icon(Icons.check, color: Colors.white, size: 16),
                          ),
                          Positioned(
                            bottom: 8,
                            right: 8,
                            child: FilledButton.tonalIcon(
                              onPressed: () => setModalState(() => mediaUrl = null),
                              icon: const Icon(Icons.refresh, size: 16),
                              label: Text(AppLocalizations.of(context)!.retake),
                              style: FilledButton.styleFrom(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                minimumSize: Size.zero,
                              ),
                            ),
                          )
                        ],
                      )
                    else
                      Row(
                        children: [
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () async {
                                final picker = ImagePicker();
                                final image = await picker.pickImage(source: ImageSource.camera, imageQuality: 70);
                                if (image != null) {
                                if (!context.mounted) return;
                                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.uploadingPhoto)));
                                try {
                                  final url = await _apiService.uploadJobPhoto(widget.jobId, image.path);
                                  setModalState(() { mediaUrl = url; });
                                } catch(e) {
                                  if (context.mounted) ErrorHandler.handleJobError(context, e);
                                }
                              }
                            },
                            icon: const Icon(Icons.camera_alt, size: 20),
                            label: Text(AppLocalizations.of(context)!.takePhoto),
                            style: OutlinedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 16),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                side: BorderSide(color: colorScheme.outlineVariant),
                                foregroundColor: colorScheme.primary,
                              ),
                            )
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: OutlinedButton.icon(
                              onPressed: () async {
                                final picker = ImagePicker();
                                final image = await picker.pickImage(source: ImageSource.gallery, imageQuality: 70);
                                if (image != null) {
                                if (!context.mounted) return;
                                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.uploadingPhoto)));
                                try {
                                  final url = await _apiService.uploadJobPhoto(widget.jobId, image.path);
                                  setModalState(() { mediaUrl = url; });
                                } catch(e) {
                                  if (context.mounted) ErrorHandler.handleJobError(context, e);
                                }
                              }
                            },
                            icon: const Icon(Icons.upload_file, size: 20),
                            label: Text(AppLocalizations.of(context)!.upload),
                            style: OutlinedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 16),
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                side: BorderSide(color: colorScheme.outlineVariant),
                                foregroundColor: colorScheme.primary,
                              ),
                            )
                          ),
                        ]
                      ),
                    const SizedBox(height: 24),
                  ],
                  
                  // Submit Button
                  SizedBox(
                    height: 56,
                    child: FilledButton(
                      onPressed: (reasonController.text.trim().isNotEmpty && (!requiresPhoto || mediaUrl != null))
                          ? () {
                              Navigator.pop(context);
                              _submitResponse(id, status: 'skipped', value: reasonController.text.trim(), mediaUrl: mediaUrl);
                            }
                          : null,
                      style: FilledButton.styleFrom(
                        backgroundColor: Colors.orange,
                        foregroundColor: Colors.white,
                        disabledBackgroundColor: colorScheme.onSurface.withValues(alpha: 0.08),
                        disabledForegroundColor: colorScheme.onSurface.withValues(alpha: 0.3),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      ),
                      child: Text(AppLocalizations.of(context)!.submitSkip, 
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                    ),
                  )
                ],
              ),
            );
          }
        );
      }
    );
  }

  int get _completedCount {
    return _items.where((item) {
      final response = _responses[item['id']];
      return response != null && (response['status'] == 'completed' || response['status'] == 'skipped');
    }).length;
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final progress = _items.isNotEmpty ? _completedCount / _items.length : 0.0;

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.checklistTitle,
          style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white),
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.white),
      ),
      body: Column(
        children: [
          // Gradient Header with Progress
          Container(
            width: double.infinity,
            padding: const EdgeInsets.fromLTRB(24, 110, 24, 32),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  colorScheme.primary,
                  colorScheme.tertiary,
                ],
              ),
              borderRadius: const BorderRadius.vertical(bottom: Radius.circular(32)),
              boxShadow: [
                BoxShadow(
                  color: colorScheme.primary.withValues(alpha: 0.3),
                  blurRadius: 16,
                  offset: const Offset(0, 4),
                ),
              ],
            ),
            child: _isLoading
                ? const SizedBox.shrink()
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          AiTranslatedText(
                            '$_completedCount / ${_items.length}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 32,
                              fontWeight: FontWeight.w800,
                              letterSpacing: 1.2,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: AiTranslatedText(
                              '${(progress * 100).toInt()}%',
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      if (_jobInfo != null) ...[
                        AiTranslatedText(
                          _jobInfo!['outletName'] ?? AppLocalizations.of(context)!.checklistTitle,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.95),
                            fontSize: 18,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (_jobInfo!['jobType'] != null)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: AiTranslatedText(
                              _jobInfo!['jobType'],
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.8),
                                fontSize: 14,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                      ] else ...[
                        Text(AppLocalizations.of(context)!.checklistTitle,
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.8),
                            fontSize: 14,
                          ),
                        ),
                      ],
                      const SizedBox(height: 16),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: LinearProgressIndicator(
                          value: progress,
                          backgroundColor: Colors.white.withValues(alpha: 0.2),
                          valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
                          minHeight: 10,
                        ),
                      ),
                    ],
                  ),
          ),

          // Checklist Items
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(32),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.error_outline, size: 48, color: colorScheme.error),
                              const SizedBox(height: 12),
                              AiTranslatedText(_error!, style: TextStyle(color: colorScheme.error), textAlign: TextAlign.center),
                            ],
                          ),
                        ),
                      )
                        : _items.isEmpty
                            ? Center(
                                child: Padding(
                                  padding: const EdgeInsets.all(24.0),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(Icons.playlist_add_check, size: 56, color: colorScheme.onSurfaceVariant.withValues(alpha: 0.4)),
                                      const SizedBox(height: 16),
                                      Text(AppLocalizations.of(context)!.noChecklistRequired,
                                        style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 15),
                                      ),
                                    ],
                                  ),
                                ),
                              )
                            : ListView.builder(
                            padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                            itemCount: _items.length,
                            itemBuilder: (context, index) {
                              final item = _items[index];
                              final id = item['id'];
                              final isMandatory = item['isMandatory'] == true;
                              final requiredMedia = item['requiredMediaType'];
                              final response = _responses[id];
                              final isCompleted = response != null && response['status'] == 'completed';
                              final isSkipped = response != null && response['status'] == 'skipped';

                              final mediaAssets = response?['mediaAssets'] as List?;
                              String? mediaUrl = (mediaAssets != null && mediaAssets.isNotEmpty) ? mediaAssets.first['url'] : null;
                              if (mediaUrl != null && mediaUrl.startsWith('/')) {
                                final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
                                mediaUrl = host + mediaUrl;
                              }

                              final requiresPhoto = requiredMedia != null && requiredMedia != 'none';

                              return _ChecklistItemCard(
                                index: index + 1,
                                title: item['title'],
                                description: item['description'],
                                isMandatory: isMandatory,
                                isCompleted: isCompleted,
                                isSkipped: isSkipped,
                                skippedReason: response?['notes'],
                                requiresPhoto: requiresPhoto,
                                mediaUrl: mediaUrl,
                                isDark: isDark,
                                colorScheme: colorScheme,
                                onToggle: (val) {
                                  if (isSkipped) return;
                                  _submitResponse(id, status: val == true ? 'completed' : 'pending');
                                },
                                onTakePhoto: () => _takePhoto(id, source: ImageSource.camera),
                                onUploadPhoto: () => _takePhoto(id, source: ImageSource.gallery),
                                onSkip: () => _showSkipDialog(id, isMandatory || requiresPhoto),
                              );
                            },
                          ),
          ),
        ],
      ),
    );
  }
}

class _ChecklistItemCard extends StatelessWidget {
  final int index;
  final String title;
  final String? description;
  final bool isMandatory;
  final bool isCompleted;
  final bool isSkipped;
  final String? skippedReason;
  final bool requiresPhoto;
  final String? mediaUrl;
  final bool isDark;
  final ColorScheme colorScheme;
  final ValueChanged<bool?> onToggle;
  final VoidCallback onTakePhoto;
  final VoidCallback onUploadPhoto;
  final VoidCallback onSkip;

  const _ChecklistItemCard({
    required this.index,
    required this.title,
    this.description,
    required this.isMandatory,
    required this.isCompleted,
    required this.isSkipped,
    this.skippedReason,
    required this.requiresPhoto,
    this.mediaUrl,
    required this.isDark,
    required this.colorScheme,
    required this.onToggle,
    required this.onTakePhoto,
    required this.onUploadPhoto,
    required this.onSkip,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      decoration: BoxDecoration(
        color: isDark
            ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.4)
            : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          width: 1.5,
          color: isCompleted
              ? Colors.green.withValues(alpha: 0.6)
              : isSkipped
                  ? Colors.orange.withValues(alpha: 0.6)
                  : colorScheme.outlineVariant.withValues(alpha: 0.4),
        ),
        boxShadow: isDark
            ? []
            : [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 12,
                  offset: const Offset(0, 4),
                ),
              ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                // Step number badge
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: isCompleted
                        ? Colors.green.withValues(alpha: 0.15)
                        : isSkipped
                            ? Colors.orange.withValues(alpha: 0.15)
                            : colorScheme.primaryContainer.withValues(alpha: 0.6),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Center(
                    child: isCompleted
                        ? const Icon(Icons.check, color: Colors.green, size: 24)
                        : isSkipped
                            ? const Icon(Icons.block, color: Colors.orange, size: 24)
                            : AiTranslatedText(
                                '$index',
                                style: TextStyle(
                                  color: colorScheme.primary,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 18,
                                ),
                              ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: AiTranslatedText(
                    title,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w700,
                      decoration: (isCompleted || isSkipped) ? TextDecoration.lineThrough : null,
                      color: (isCompleted || isSkipped)
                          ? colorScheme.onSurface.withValues(alpha: 0.4)
                          : colorScheme.onSurface,
                    ),
                  ),
                ),
                if (isMandatory)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.red.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(6),
                      border: Border.all(color: Colors.red.withValues(alpha: 0.2)),
                    ),
                    child: Text(AppLocalizations.of(context)!.requiredBadge,
                      style: const TextStyle(color: Colors.red, fontWeight: FontWeight.w600, fontSize: 12),
                    ),
                  ),
              ],
            ),
            if (description != null) ...[
              const SizedBox(height: 12),
              AiTranslatedText(
                description!,
                style: TextStyle(color: colorScheme.onSurfaceVariant.withValues(alpha: 0.8), fontSize: 14, height: 1.4),
              ),
            ],
            const SizedBox(height: 20),
            
            // Interaction Area
            if (isSkipped)
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.orange.withValues(alpha: 0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.orange.withValues(alpha: 0.3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.warning_amber_rounded, color: Colors.orange, size: 20),
                        const SizedBox(width: 8),
                        Text(AppLocalizations.of(context)!.taskSkipped, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.orange)),
                      ],
                    ),
                    if (skippedReason != null && skippedReason!.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      AiTranslatedText('Reason: $skippedReason', style: const TextStyle(fontSize: 14)),
                    ],
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () => onToggle(false),
                      style: OutlinedButton.styleFrom(foregroundColor: Colors.orange, side: const BorderSide(color: Colors.orange)),
                      child: Text(AppLocalizations.of(context)!.undoSkip),
                    )
                  ]
                )
              )
            else ...[
              requiresPhoto
                  ? Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        if (mediaUrl != null)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 16),
                            child: Stack(
                              alignment: Alignment.topRight,
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: Image.network(mediaUrl!, height: 160, width: double.infinity, fit: BoxFit.cover),
                                ),
                                Container(
                                  margin: const EdgeInsets.all(8),
                                  padding: const EdgeInsets.all(6),
                                  decoration: const BoxDecoration(
                                    color: Colors.green,
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.check, color: Colors.white, size: 20),
                                ),
                              ],
                            ),
                          ),
                        Row(
                          children: [
                            Expanded(
                              child: SizedBox(
                                height: 56,
                                child: FilledButton.icon(
                                  onPressed: onTakePhoto,
                                  icon: Icon(mediaUrl != null ? Icons.cameraswitch : Icons.camera_alt, size: 20),
                                  label: AiTranslatedText(
                                    mediaUrl != null ? AppLocalizations.of(context)!.retake : AppLocalizations.of(context)!.capture,
                                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                                  ),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: mediaUrl != null ? colorScheme.secondary.withValues(alpha: 0.8) : colorScheme.primary,
                                    elevation: 0,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                    padding: const EdgeInsets.symmetric(horizontal: 8),
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: SizedBox(
                                height: 56,
                                child: OutlinedButton.icon(
                                  onPressed: onUploadPhoto,
                                  icon: const Icon(Icons.upload_file, size: 20),
                                  label: Text(AppLocalizations.of(context)!.upload,
                                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                                  ),
                                  style: OutlinedButton.styleFrom(
                                    elevation: 0,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                    side: BorderSide(color: colorScheme.primary, width: 1.5),
                                    padding: const EdgeInsets.symmetric(horizontal: 8),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    )
                  : InkWell(
                      onTap: () => onToggle(!isCompleted),
                      borderRadius: BorderRadius.circular(12),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
                        decoration: BoxDecoration(
                          color: isCompleted ? Colors.green.withValues(alpha: 0.08) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.4),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: isCompleted ? Colors.green.withValues(alpha: 0.5) : Colors.transparent,
                            width: 1.5,
                          ),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            SizedBox(
                              width: 24,
                              height: 24,
                              child: Checkbox(
                                value: isCompleted,
                                onChanged: onToggle,
                                activeColor: Colors.green,
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                                side: BorderSide(color: colorScheme.outline, width: 1.5),
                              ),
                            ),
                            const SizedBox(width: 12),
                            AiTranslatedText(
                              isCompleted ? AppLocalizations.of(context)!.stateCompleted : AppLocalizations.of(context)!.tapToMarkDone,
                              style: TextStyle(
                                color: isCompleted ? Colors.green : colorScheme.primary,
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
              if (!isCompleted) ...[
                const SizedBox(height: 12),
                Center(
                  child: OutlinedButton.icon(
                    onPressed: onSkip,
                    icon: const Icon(Icons.warning_amber_rounded, size: 18),
                    label: Text(AppLocalizations.of(context)!.cannotComplete,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
                    ),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.orange,
                      side: BorderSide(color: Colors.orange.withValues(alpha: 0.4), width: 1.2),
                      backgroundColor: Colors.orange.withValues(alpha: 0.08),
                      elevation: 0,
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  )
                )
              ]
            ]
          ],
        ),
      ),
    );
  }
}
