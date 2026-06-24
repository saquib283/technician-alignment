import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/services/checklist_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:audioplayers/audioplayers.dart';
import 'package:technician_alignment/services/translation_service.dart';

class OutletJobDetailScreen extends StatefulWidget {
  final Map<String, dynamic> job;

  const OutletJobDetailScreen({super.key, required this.job});

  @override
  State<OutletJobDetailScreen> createState() => _OutletJobDetailScreenState();
}

class _OutletJobDetailScreenState extends State<OutletJobDetailScreen> {
  late Map<String, dynamic> _job;
  List<dynamic> _checklistItems = [];
  Map<String, dynamic> _checklistResponses = {};
  bool _isLoadingChecklist = false;
  final AudioPlayer _audioPlayer = AudioPlayer();
  bool _isPlayingInstructions = false;

  @override
  void initState() {
    super.initState();
    _job = widget.job;
    _refreshJobDetails();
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
    _audioPlayer.dispose();
    super.dispose();
  }

  Future<void> _refreshJobDetails() async {
    try {
      final updatedJob = await ApiService().getJobById(_job['id']);
      if (mounted) {
        setState(() {
          _job = updatedJob['job'] ?? updatedJob;
        });
        if (_job['isExternal'] == true) {
          _fetchChecklist();
        }
      }
    } catch (e) {
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
    }
  }

  Future<void> _fetchChecklist() async {
    setState(() => _isLoadingChecklist = true);
    try {
      final checklist = await ChecklistService().getChecklist(_job['id']);
      List<dynamic> responsesList = (checklist['responses'] as List<dynamic>?) ?? [];
      final respMap = <String, dynamic>{};
      for (var r in responsesList) {
        if (r['checklistItemId'] != null) {
          respMap[r['checklistItemId']] = r;
        }
      }
      if (mounted) {
        setState(() {
          _checklistItems = (checklist['items'] as List<dynamic>?) ?? [];
          _checklistResponses = respMap;
          _isLoadingChecklist = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoadingChecklist = false);
      }
    }
  }

  Future<void> _toggleChecklistItem(String itemId, bool completed) async {
    try {
      await ChecklistService().submitResponse(
        _job['id'],
        itemId,
        status: completed ? 'completed' : 'pending',
      );
      _fetchChecklist();
    } catch (e) {
      if (mounted) {
        ErrorHandler.handleJobError(context, e);
      }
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

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(scheme: 'tel', path: phoneNumber);
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri);
    } else {
      if (mounted) {
        ErrorHandler.showErrorSnackbar(context, 'Could not initiate call to $phoneNumber');
      }
    }
  }

  Color _getPriorityColor(String priority, ColorScheme colorScheme) {
    switch (priority) {
      case 'Urgent': return Colors.red;
      case 'High': return Colors.orange;
      case 'Medium': return Colors.amber;
      case 'Low': return Colors.green;
      default: return colorScheme.primary;
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final priority = _job['priority'] ?? 'Medium';
    final priorityColor = _getPriorityColor(priority, colorScheme);

    final scheduledStart = _job['scheduledStart'] != null
        ? DateFormat('MMM d, yyyy').format(DateTime.parse(_job['scheduledStart']).toLocal())
        : '';
    final scheduledTime = _job['scheduledStart'] != null
        ? DateFormat('h:mm a').format(DateTime.parse(_job['scheduledStart']).toLocal())
        : '';
    final scheduledEnd = _job['scheduledEnd'] != null
        ? DateFormat('h:mm a').format(DateTime.parse(_job['scheduledEnd']).toLocal())
        : '';
    final timeText = scheduledEnd.isNotEmpty ? '$scheduledTime - $scheduledEnd' : scheduledTime;

    final hasTechnician = _job['technician'] != null;
    final tech = _job['technician'];
    final externalTech = _job['externalTechnician'];
    final isExternal = _job['isExternal'] == true;

    // QR code data for unclaimed external job
    final qrData = 'https://app.technicianalignment.com/onboard/${_job['id']}';

    final jobState = _job['state'];
    final showOtp = jobState == 'OnSite' && !isExternal && _job['startOtp'] != null;
    final showSignOff = (jobState == 'AwaitingConfirmation' || jobState == 'Completed' || jobState == 'AwaitingRating') && !isExternal && (_job['happyCode'] != null || _job['unhappyCode'] != null);

    return Scaffold(
      backgroundColor: colorScheme.surface,
      appBar: AppBar(
        title: Text(
          isExternal ? 'External Vendor Job' : 'Internal Job Tracking',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _refreshJobDetails,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refreshJobDetails,
        child: ListView(
          padding: const EdgeInsets.all(24.0),
          children: [
            // Status and Header Info
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [colorScheme.primary, colorScheme.tertiary],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.white.withAlpha(50),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          Formatters.formatJobState(context, _job['state']),
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: priorityColor,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Text(
                          priority,
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  Text(
                    _job['jobType']?['name'] ?? 'General Job',
                    style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.bold),
                  ),
                  if (_job['externalTicketNo'] != null) ...[
                    const SizedBox(height: 6),
                    Text(
                      'Ticket Reference: ${_job['externalTicketNo']}',
                      style: const TextStyle(color: Colors.white70, fontSize: 14),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Schedule info
            _buildInfoCard(
              context,
              colorScheme,
              isDark,
              icon: Icons.calendar_today,
              title: scheduledStart.isNotEmpty ? scheduledStart : 'No Schedule Date',
              subtitle: timeText.isNotEmpty ? timeText : 'No Schedule Time Specified',
            ),
            const SizedBox(height: 24),

            // OTP and Completion codes (For internal jobs)
            if (showOtp || showSignOff) ...[
              Text(
                'Verification Codes (For Technician)',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: colorScheme.surfaceContainerHighest.withAlpha(80),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
                ),
                child: Column(
                  children: [
                    if (showOtp)
                      _buildCodeRow('Start Work OTP', _job['startOtp'] ?? '----', Colors.blue, 'Share this with the technician upon arrival to begin work.'),
                    if (showOtp && showSignOff)
                      const Divider(height: 32),
                    if (showSignOff) ...[
                      _buildCodeRow('Satisfaction Code (Happy)', _job['happyCode'] ?? '----', Colors.green, 'Provide this to mark the job as successfully completed.'),
                      const Divider(height: 32),
                      _buildCodeRow('Unsatisfied Code (Unhappy)', _job['unhappyCode'] ?? '----', Colors.red, 'Provide this if the job is incomplete or unsatisfactory.'),
                    ]
                  ],
                ),
              ),
              const SizedBox(height: 24),
            ],

            // Onboarding QR Code (For unclaimed external jobs)
            if (isExternal && _job['state'] == 'Created' && externalTech == null) ...[
              Text(
                'Vendor Onboarding QR Code',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: isDark ? Colors.black26 : Colors.grey.shade100,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
                ),
                child: Column(
                  children: [
                    const Icon(Icons.qr_code_2, size: 48, color: Colors.blue),
                    const SizedBox(height: 12),
                    const Text(
                      'Ask the external vendor to scan this QR code to onboard and claim this job.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 14, color: Colors.grey),
                    ),
                    const SizedBox(height: 20),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                      child: QrImageView(
                        data: qrData,
                        version: QrVersions.auto,
                        size: 180.0,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
            ],

            // Technician details
            if (!isExternal && hasTechnician) ...[
              Text(
                'Assigned Technician',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              _buildTechnicianCard(context, colorScheme, isDark, tech),
              const SizedBox(height: 24),
            ],

            // External technician details
            if (isExternal && externalTech != null) ...[
              Text(
                'External Vendor Details',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              _buildExternalTechnicianCard(context, colorScheme, isDark, externalTech),
              const SizedBox(height: 24),
            ],

            // Instructions / Description
            Row(
              children: [
                Text(
                  'Job Instructions',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                ),
                const Spacer(),
                IconButton(
                  icon: Icon(
                    _isPlayingInstructions ? Icons.stop_circle_rounded : Icons.volume_up_rounded,
                    color: colorScheme.primary,
                  ),
                  onPressed: () {
                    final text = _job['description'] ?? 'No instructions provided.';
                    _toggleTTS(text);
                  },
                  tooltip: _isPlayingInstructions ? 'Stop listening' : 'Listen to instructions',
                ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: colorScheme.surfaceContainerHighest.withAlpha(50),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
              ),
              child: Text(
                _job['description'] ?? 'No instructions provided.',
                style: const TextStyle(fontSize: 15, height: 1.5),
              ),
            ),
            const SizedBox(height: 24),

            // External Job Checklist Management (Only for external jobs)
            if (isExternal) ...[
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Checklist & Progress',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  if (_isLoadingChecklist)
                    const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                ],
              ),
              const SizedBox(height: 12),
              if (_checklistItems.isEmpty)
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withAlpha(30),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Center(
                    child: Text('No checklist items defined.', style: TextStyle(color: Colors.grey)),
                  ),
                )
              else
                ..._checklistItems.map((item) {
                  final id = item['id'];
                  final response = _checklistResponses[id];
                  final isCompleted = response != null && response['status'] == 'completed';
                  return Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    child: CheckboxListTile(
                      title: Text(
                        item['title'] ?? '',
                        style: TextStyle(
                          decoration: isCompleted ? TextDecoration.lineThrough : null,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      subtitle: item['description'] != null ? Text(item['description']) : null,
                      value: isCompleted,
                      onChanged: (val) {
                        _toggleChecklistItem(id, val ?? false);
                      },
                      controlAffinity: ListTileControlAffinity.leading,
                    ),
                  );
                }),
              const SizedBox(height: 24),
            ],

            // Job Timeline Events
            if (_job['events'] != null && (_job['events'] as List).isNotEmpty) ...[
              Text(
                'Job Event Timeline',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 12),
              ...(_job['events'] as List).map((event) {
                final timestamp = DateTime.tryParse(event['timestamp'] ?? '');
                final timeStr = timestamp != null
                    ? DateFormat('MMM d, h:mm a').format(timestamp.toLocal())
                    : '';
                final actorName = event['actor']?['name'] ?? 'System';
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    border: Border(left: BorderSide(color: colorScheme.primary, width: 3)),
                    color: colorScheme.surfaceContainerHighest.withAlpha(20),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            event['eventType'] ?? 'StateChange',
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          Text(timeStr, style: const TextStyle(fontSize: 11, color: Colors.grey)),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'By: $actorName',
                        style: const TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                      if (event['details'] != null) ...[
                        const SizedBox(height: 4),
                        Text(
                          'Details: ${event['details']}',
                          style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic),
                        ),
                      ]
                    ],
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildInfoCard(
    BuildContext context,
    ColorScheme colorScheme,
    bool isDark, {
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest.withAlpha(55) : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            backgroundColor: colorScheme.primaryContainer.withAlpha(80),
            child: Icon(icon, color: colorScheme.primary),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                const SizedBox(height: 4),
                Text(subtitle, style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13)),
              ],
            ),
          )
        ],
      ),
    );
  }

  Widget _buildCodeRow(String label, String code, Color color, String instruction) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 14, color: Colors.grey)),
                const SizedBox(height: 4),
                Text(
                  instruction,
                  style: const TextStyle(fontSize: 11, color: Colors.grey),
                ),
              ],
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: color.withAlpha(25),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: color.withAlpha(80), width: 1.5),
              ),
              child: Text(
                code,
                style: TextStyle(color: color, fontSize: 20, fontWeight: FontWeight.bold, letterSpacing: 1.5),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildTechnicianCard(
    BuildContext context,
    ColorScheme colorScheme,
    bool isDark,
    Map<String, dynamic> tech,
  ) {
    String rawUrl = tech['profilePhotoUrl'] ?? '';
    if (rawUrl.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      rawUrl = host + rawUrl;
    }
    final photoUrl = rawUrl.isNotEmpty ? rawUrl : null;

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest.withAlpha(55) : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
      ),
      child: Row(
        children: [
          UserAvatar(
            radius: 28,
            photoUrl: photoUrl,
            name: tech['name'] ?? 'Tech',
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(tech['name'] ?? 'Unassigned', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                if (tech['employeeId'] != null)
                  Text('ID: ${tech['employeeId']}', style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13)),
                if (tech['phone'] != null)
                  Text(tech['phone'], style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13)),
              ],
            ),
          ),
          if (tech['phone'] != null)
            IconButton.filledTonal(
              icon: const Icon(Icons.phone),
              onPressed: () => _makePhoneCall(tech['phone']),
            ),
        ],
      ),
    );
  }

  Widget _buildExternalTechnicianCard(
    BuildContext context,
    ColorScheme colorScheme,
    bool isDark,
    Map<String, dynamic> externalTech,
  ) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest.withAlpha(55) : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: colorScheme.outlineVariant.withAlpha(50)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 28,
                backgroundColor: colorScheme.secondaryContainer,
                child: Icon(Icons.person_outline, color: colorScheme.secondary),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(externalTech['name'] ?? 'Vendor Name', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                    if (externalTech['companyName'] != null)
                      Text(externalTech['companyName'], style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13)),
                    if (externalTech['phone'] != null)
                      Text(externalTech['phone'], style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13)),
                  ],
                ),
              ),
              if (externalTech['phone'] != null)
                IconButton.filledTonal(
                  icon: const Icon(Icons.phone),
                  onPressed: () => _makePhoneCall(externalTech['phone']),
                ),
            ],
          ),
          if (externalTech['workSpecialization'] != null) ...[
            const Divider(height: 24),
            Text(
              'Specialization: ${externalTech['workSpecialization']}',
              style: const TextStyle(fontSize: 13),
            ),
          ],
        ],
      ),
    );
  }
}
