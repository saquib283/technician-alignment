import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:url_launcher/url_launcher.dart';

import 'package:technician_alignment/screens/admin/manage_job_screen.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class AdminJobDetailScreen extends StatefulWidget {
  final Map<String, dynamic> job;

  const AdminJobDetailScreen({super.key, required this.job});

  @override
  State<AdminJobDetailScreen> createState() => _AdminJobDetailScreenState();
}

class _AdminJobDetailScreenState extends State<AdminJobDetailScreen> {
  late Map<String, dynamic> _job;

  @override
  void initState() {
    super.initState();
    _job = Map<String, dynamic>.from(widget.job);
  }

  Widget _buildImage(String url, {double? width, double? height, BoxFit fit = BoxFit.cover}) {
    if (url.startsWith('data:image')) {
      final base64Str = url.split(',').last;
      return Image.memory(base64Decode(base64Str), width: width, height: height, fit: fit);
    }
    String finalUrl = url;
    if (url.startsWith('/uploads')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      finalUrl = '$host$url';
    }
    return Image.network(finalUrl, width: width, height: height, fit: fit);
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

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(scheme: 'tel', path: phoneNumber);
    try {
      await launchUrl(launchUri);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not launch phone')),
        );
      }
    }
  }

  String _stripHtml(String html) {
    return html.replaceAll(RegExp(r'<[^>]*>|&[^;]+;'), '').trim();
  }

  String _formatDateString(String dateStr) {
    try {
      final date = DateTime.parse(dateStr).toLocal();
      return DateFormat('MMM dd, yyyy hh:mm a').format(date);
    } catch (e) {
      return dateStr;
    }
  }

  void _showTicketBottomSheet(BuildContext context) {
    final ticketData = _job['externalTicketData'];
    if (ticketData == null || ticketData is! Map) return;

    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final List<dynamic> replies = (ticketData['replies'] is List) ? ticketData['replies'] : [];

    final Map<String, String> cleanData = {};
    for (final entry in ticketData.entries) {
      final key = entry.key.toString();
      var value = entry.value;

      if (key == 'replies') continue;
      if (value == null || value == 'N/A') continue;
      if (value is List && value.isEmpty) continue;
      if (value.toString() == '[]') continue;

      if (value is Map) {
        if (value.containsKey('name')) {
          value = value['name'];
        } else {
          continue; 
        }
      }

      String strValue = value.toString();

      if (strValue.contains('<')) {
        strValue = _stripHtml(strValue);
      }

      if (strValue.contains('T') && strValue.endsWith('Z')) {
        strValue = _formatDateString(strValue);
      }

      if (strValue.trim().isEmpty) continue;

      var titleKey = key.replaceAll('_', ' ');
      titleKey = titleKey.replaceAllMapped(RegExp(r'[A-Z]'), (match) => ' ${match.group(0)}').trim();
      final formattedKey = titleKey.isNotEmpty ? '${titleKey[0].toUpperCase()}${titleKey.substring(1).toLowerCase()}' : titleKey;

      cleanData[formattedKey] = strValue;
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) {
        return Container(
          decoration: BoxDecoration(
            color: isDark ? colorScheme.surface : Colors.white,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          padding: const EdgeInsets.all(24),
          constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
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
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.orange.withValues(alpha: 0.15),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(Icons.confirmation_number_rounded, color: Colors.orange.shade800, size: 24),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          AppLocalizations.of(context)!.linkedTicketDetails,
                          style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey),
                        ),
                        Text(
                          '#${_job['externalTicketNo']}',
                          style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(Icons.close),
                    onPressed: () => Navigator.pop(context),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              const Divider(),
              const SizedBox(height: 20),
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      ...cleanData.entries.map<Widget>((entry) {
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 16.0),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                entry.key,
                                style: TextStyle(
                                  fontSize: 12,
                                  color: colorScheme.onSurfaceVariant,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                entry.value,
                                style: TextStyle(
                                  fontSize: 15,
                                  height: 1.4,
                                  color: colorScheme.onSurface,
                                ),
                              ),
                              const SizedBox(height: 16),
                              Divider(
                                color: colorScheme.outlineVariant.withValues(alpha: 0.3),
                                height: 1,
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                      if (replies.isNotEmpty) ...[
                        const SizedBox(height: 8),
                        Text(
                          'Replies',
                          style: TextStyle(
                            fontSize: 13,
                            color: colorScheme.primary,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 0.5,
                          ),
                        ),
                        const SizedBox(height: 12),
                        ...replies.map((reply) {
                          final userName = reply['user']?['name'] ?? 'Unknown User';
                          final content = _stripHtml(reply['content']?.toString() ?? '');
                          final dateStr = reply['created_at']?.toString() ?? '';
                          final formattedDate = dateStr.isNotEmpty ? _formatDateString(dateStr) : '';

                          return Container(
                            width: double.infinity,
                            margin: const EdgeInsets.only(bottom: 12),
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.4) : Colors.blueGrey.shade50,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: isDark ? colorScheme.outlineVariant : Colors.blueGrey.shade100),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                  children: [
                                    Text(
                                      userName,
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                                    ),
                                    Text(
                                      formattedDate,
                                      style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 11),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  content,
                                  style: TextStyle(
                                    fontSize: 14,
                                    height: 1.4,
                                    color: colorScheme.onSurface,
                                  ),
                                ),
                              ],
                            ),
                          );
                        }).toList(),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  int _getCurrentStep(String state) {
    final states = [
      'Created',
      'Assigned',
      'Accepted',
      'EnRoute',
      'OnSite',
      'Punched In',
      'InProgress',
      'AwaitingConfirmation',
      'Completed'
    ];
    int idx = states.indexOf(state);
    if (idx == -1 && state == 'OnHold') return 6; // Treat OnHold as InProgress for progress bar
    if (idx == -1 && state == 'Cancelled') return 0;
    if (idx == -1) return 0;
    return idx;
  }

  DateTime? _getStepTimestamp(String stateKey) {
    if (_job['events'] == null) {
      if (stateKey == 'Created' && _job['createdAt'] != null) {
        return DateTime.parse(_job['createdAt']).toLocal();
      }
      return null;
    }
    
    final events = _job['events'] as List;
    
    if (stateKey == 'Created') {
      final evt = events.firstWhere((e) => e['eventType'] == 'Created', orElse: () => null);
      if (evt != null && evt['timestamp'] != null) {
        return DateTime.parse(evt['timestamp']).toLocal();
      }
      if (_job['createdAt'] != null) {
        return DateTime.parse(_job['createdAt']).toLocal();
      }
    } else if (stateKey == 'Punched In') {
      if (_job['timeEntries'] != null && (_job['timeEntries'] as List).isNotEmpty) {
        final entries = _job['timeEntries'] as List;
        final firstEntry = entries.first;
        if (firstEntry['startTime'] != null) {
          return DateTime.parse(firstEntry['startTime']).toLocal();
        }
      }
      // If no timeEntries, maybe fallback to InProgress state transition time
      final evt = events.firstWhere((e) => e['eventType'] == 'StateChanged' && e['details'] != null && e['details']['to'] == 'InProgress', orElse: () => null);
      if (evt != null && evt['timestamp'] != null) {
        return DateTime.parse(evt['timestamp']).toLocal();
      }
    } else {
      // Map display titles to actual state enum values
      String actualState = stateKey.replaceAll(' ', '');
      
      final evt = events.firstWhere((e) {
        if (e['eventType'] == 'StateChanged' && e['details'] != null && e['details']['to'] == actualState) return true;
        if (e['eventType'] == actualState) return true;
        return false;
      }, orElse: () => null);
      
      if (evt != null && evt['timestamp'] != null) {
        return DateTime.parse(evt['timestamp']).toLocal();
      }
    }
    return null;
  }

  List<Step> _buildSteps(String currentState, ColorScheme colorScheme) {
    final states = [
      {'title': 'Created', 'desc': 'Job logged in the system'},
      {'title': 'Assigned', 'desc': 'Technician assigned'},
      {'title': 'Accepted', 'desc': 'Technician accepted the job'},
      {'title': 'EnRoute', 'desc': 'Technician on the way'},
      {'title': 'OnSite', 'desc': 'Arrived at outlet'},
      {'title': 'Punched In', 'desc': 'Technician punched in for work'},
      {'title': 'In Progress', 'desc': 'Work is being performed'},
      {'title': 'Awaiting Confirmation', 'desc': 'Waiting for manager OTP'},
      {'title': 'Completed', 'desc': 'Job successfully finished'}
    ];

    int currentIdx = _getCurrentStep(currentState);

    return states.asMap().entries.map((entry) {
      int idx = entry.key;
      var stateData = entry.value;

      bool isActive = idx <= currentIdx;
      StepState stepState = isActive ? StepState.complete : StepState.indexed;

      if (idx == currentIdx && currentState != 'Completed') {
        stepState = StepState.editing;
      }

      if (idx == currentIdx && currentState == 'OnHold') {
        stepState = StepState.error;
        stateData['desc'] = 'Job is currently ON HOLD';
      }

      final timestamp = _getStepTimestamp(stateData['title']!);
      final timeStr = timestamp != null ? DateFormat('MMM d, h:mm a').format(timestamp) : '';

      return Step(
        title: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              stateData['title']!,
              style: TextStyle(
                fontWeight: isActive ? FontWeight.bold : FontWeight.normal,
                color: isActive ? colorScheme.primary : (idx < currentIdx ? colorScheme.onSurface : colorScheme.onSurface.withValues(alpha: 0.5)),
              ),
            ),
            if (timeStr.isNotEmpty)
              Text(
                timeStr,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: isActive ? colorScheme.primary : colorScheme.onSurfaceVariant,
                ),
              ),
          ],
        ),
        subtitle: Text(
          stateData['desc']!,
          style: TextStyle(
            fontSize: 12,
            color: isActive ? colorScheme.primary.withValues(alpha: 0.8) : colorScheme.onSurface.withValues(alpha: 0.5),
          ),
        ),
        content: const SizedBox.shrink(),
        isActive: isActive,
        state: stepState,
      );
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final priority = _job['priority'] ?? 'Medium';
    final priorityColor = _getPriorityColor(priority, colorScheme);
    final state = _job['state'] ?? 'Created';

    final scheduledStart = _job['scheduledStart'] != null
        ? DateFormat('MMM d, yyyy h:mm a').format(DateTime.parse(_job['scheduledStart']).toLocal())
        : 'Not Scheduled';

    final outlet = _job['outlet'] ?? {};
    final address = [
      outlet['address'],
      outlet['city'],
      outlet['state'],
      outlet['pincode'],
    ].where((e) => e != null && e.toString().trim().isNotEmpty).join(', ');

    return Scaffold(
      backgroundColor: colorScheme.surface,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 200,
            pinned: true,
            backgroundColor: colorScheme.primary,
            iconTheme: const IconThemeData(color: Colors.white),
            actions: [
              if (state != 'Completed' && state != 'Cancelled')
                IconButton(
                  icon: const Icon(Icons.edit_document, color: Colors.white),
                  tooltip: 'Manage Job',
                  onPressed: () async {
                    final updated = await Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => ManageJobScreen(job: _job)),
                    );
                    if (updated == true) {
                      if (!mounted) return;
                      Navigator.pop(context, true); // Pop back to dashboard to refresh
                    }
                  },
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
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.black26,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.info_outline, size: 14, color: Colors.white),
                                  const SizedBox(width: 6),
                                  Text(
                                    Formatters.formatJobState(context, state),
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: priorityColor.withValues(alpha: 0.9),
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.flag_rounded, size: 14, color: Colors.white),
                                  const SizedBox(width: 6),
                                  Text(
                                    priority,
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
                        const SizedBox(height: 16),
                        Text(
                          _job['jobType']?['name'] ?? 'General Job',
                          style: const TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                            height: 1.2,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Schedule & Description
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: colorScheme.primaryContainer.withValues(alpha: 0.5),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Icon(Icons.calendar_month_rounded, color: colorScheme.primary, size: 28),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              AppLocalizations.of(context)!.scheduledStart,
                              style: const TextStyle(fontSize: 12, color: Colors.grey, fontWeight: FontWeight.bold),
                            ),
                            Text(
                              scheduledStart,
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  if (_job['description'] != null && _job['description'].toString().isNotEmpty) ...[
                    Text(
                      AppLocalizations.of(context)!.descriptionLabel,
                      style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.bold, color: Colors.grey),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _job['description'],
                      style: const TextStyle(fontSize: 15, height: 1.5),
                    ),
                    const SizedBox(height: 24),
                  ],

                  if (_job['externalTicketNo'] != null) ...[
                    Text(
                      AppLocalizations.of(context)!.linkedTicket,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: () => _showTicketBottomSheet(context),
                      child: Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: Colors.orange.withValues(alpha: 0.3)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(Icons.confirmation_number_rounded, color: Colors.orange.shade800, size: 20),
                                const SizedBox(width: 8),
                                Expanded(
                                  child: Text(
                                    'Ticket #${_job['externalTicketNo']}',
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                      color: isDark ? Colors.orange.shade300 : Colors.orange.shade900,
                                      fontSize: 16,
                                    ),
                                  ),
                                ),
                                Icon(Icons.chevron_right_rounded, color: Colors.orange.shade800),
                              ],
                            ),
                          if (_job['externalTicketData'] != null && _job['externalTicketData'] is Map) ...[
                            const SizedBox(height: 8),
                            if (_job['externalTicketData']['title'] != null)
                              Text(
                                _job['externalTicketData']['title'].toString(),
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                            if (_job['externalTicketData']['description'] != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 4.0),
                                child: Text(
                                  _job['externalTicketData']['description'].toString(),
                                  style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
                                ),
                              ),
                            if (_job['externalTicketData']['status'] != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 8.0),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.orange.withValues(alpha: 0.2),
                                    borderRadius: BorderRadius.circular(4),
                                  ),
                                  child: Text(
                                    _job['externalTicketData']['status'].toString().toUpperCase(),
                                    style: TextStyle(
                                      color: Colors.orange.shade800,
                                      fontSize: 10,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  ],

                  if (_job['tasks'] != null && (_job['tasks'] as List).isNotEmpty) ...[
                    Text(
                      AppLocalizations.of(context)!.tasklistProgress,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.2)),
                        boxShadow: isDark
                            ? []
                            : [
                                BoxShadow(
                                  color: colorScheme.shadow.withValues(alpha: 0.05),
                                  blurRadius: 16,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                AppLocalizations.of(context)!.tasksCompleted(
                                  (_job['tasks'] as List).where((t) => t['status'] == 'completed').length,
                                  (_job['tasks'] as List).length
                                ),
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                              ),
                              Text(
                                '${(((_job['tasks'] as List).where((t) => t['status'] == 'completed').length / (_job['tasks'] as List).length) * 100).toInt()}%',
                                style: TextStyle(color: colorScheme.primary, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(4),
                            child: LinearProgressIndicator(
                              value: (_job['tasks'] as List).where((t) => t['status'] == 'completed').length / (_job['tasks'] as List).length,
                              minHeight: 8,
                              backgroundColor: colorScheme.primary.withValues(alpha: 0.2),
                              valueColor: AlwaysStoppedAnimation<Color>(colorScheme.primary),
                            ),
                          ),
                          const SizedBox(height: 16),
                          const Divider(),
                          const SizedBox(height: 8),
                          ...(_job['tasks'] as List).map((task) {
                            final isCompleted = task['status'] == 'completed';
                            final hasMedia = task['mediaAssets'] != null && (task['mediaAssets'] as List).isNotEmpty;
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 12.0),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Icon(
                                        isCompleted ? Icons.check_circle_rounded : Icons.radio_button_unchecked_rounded,
                                        color: isCompleted ? Colors.green : Colors.grey,
                                        size: 20,
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Text(
                                          task['title'] ?? 'Task',
                                          style: TextStyle(
                                            fontSize: 14,
                                            color: isCompleted ? Colors.grey : colorScheme.onSurface,
                                            decoration: isCompleted ? TextDecoration.lineThrough : null,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  if (hasMedia) ...[
                                    const SizedBox(height: 8),
                                    Padding(
                                      padding: const EdgeInsets.only(left: 32.0),
                                      child: Wrap(
                                        spacing: 8,
                                        runSpacing: 8,
                                        children: (task['mediaAssets'] as List).map<Widget>((media) {
                                          return GestureDetector(
                                            onTap: () {
                                              showDialog(
                                                context: context,
                                                builder: (_) => Dialog(
                                                  backgroundColor: Colors.transparent,
                                                  insetPadding: EdgeInsets.zero,
                                                  child: Stack(
                                                    alignment: Alignment.center,
                                                    children: [
                                                      InteractiveViewer(
                                                        child: _buildImage(media['url'], fit: BoxFit.contain),
                                                      ),
                                                      Positioned(
                                                        top: 40,
                                                        right: 20,
                                                        child: IconButton(
                                                          icon: const Icon(Icons.close, color: Colors.white, size: 30),
                                                          onPressed: () => Navigator.pop(context),
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                              );
                                            },
                                            child: ClipRRect(
                                              borderRadius: BorderRadius.circular(8),
                                              child: _buildImage(
                                                media['url'],
                                                width: 60,
                                                height: 60,
                                                fit: BoxFit.cover,
                                              ),
                                            ),
                                          );
                                        }).toList(),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),
                  ],

                  const Divider(),
                  const SizedBox(height: 16),

                  // Progress Tracker
                  Text(
                    'Job Progress',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  Container(
                    decoration: BoxDecoration(
                      color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.2)),
                      boxShadow: isDark
                          ? []
                          : [
                              BoxShadow(
                                color: colorScheme.shadow.withValues(alpha: 0.05),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ],
                    ),
                    child: Stepper(
                      physics: const NeverScrollableScrollPhysics(),
                      controlsBuilder: (context, details) => const SizedBox.shrink(),
                      currentStep: _getCurrentStep(state),
                      steps: _buildSteps(state, colorScheme),
                    ),
                  ),

                  const SizedBox(height: 32),

                  // Outlet Details
                  Text(
                    'Outlet Details',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    decoration: BoxDecoration(
                      color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.2)),
                      boxShadow: isDark
                          ? []
                          : [
                              BoxShadow(
                                color: colorScheme.shadow.withValues(alpha: 0.05),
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
                                backgroundColor: colorScheme.tertiaryContainer,
                                child: Icon(Icons.storefront_rounded, color: colorScheme.tertiary),
                              ),
                              const SizedBox(width: 16),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      outlet['name'] ?? 'Unknown Outlet',
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                                    ),
                                    if (outlet['code'] != null)
                                      Text(
                                        'Code: ${outlet['code']}',
                                        style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
                                      ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        Divider(height: 1, color: colorScheme.outlineVariant.withValues(alpha: 0.2)),
                        Padding(
                          padding: const EdgeInsets.all(20),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Icon(Icons.location_on_rounded, size: 20, color: colorScheme.onSurfaceVariant),
                              const SizedBox(width: 16),
                              Expanded(
                                child: Text(
                                  address.isNotEmpty ? address : 'No address provided',
                                  style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 14, height: 1.5),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 32),

                  // Technician Details
                  Text(
                    'Assigned Technician',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 12),
                  Builder(
                    builder: (context) {
                      final bool isExternal = _job['isExternal'] == true;
                      final techInfo = isExternal ? _job['externalTechnician'] : _job['technician'];
                      final bool hasTech = techInfo != null;

                      if (!hasTech) {
                        return Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: colorScheme.errorContainer.withValues(alpha: 0.5),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: colorScheme.error.withValues(alpha: 0.3)),
                          ),
                          child: Row(
                            children: [
                              Icon(Icons.person_off, color: colorScheme.error),
                              const SizedBox(width: 16),
                              Text(
                                'No technician assigned yet.',
                                style: TextStyle(color: colorScheme.onErrorContainer, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                        );
                      }

                      final String techName = techInfo['name'] ?? 'Unknown';
                      final String? techPhone = techInfo['phone'];

                      return Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.2)),
                          boxShadow: isDark
                              ? []
                              : [
                                  BoxShadow(
                                    color: colorScheme.shadow.withValues(alpha: 0.05),
                                    blurRadius: 16,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                        ),
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 24,
                              backgroundColor: isExternal ? colorScheme.tertiaryContainer : colorScheme.primaryContainer,
                              child: Text(
                                techName.substring(0, 1).toUpperCase(),
                                style: TextStyle(
                                  color: isExternal ? colorScheme.onTertiaryContainer : colorScheme.onPrimaryContainer,
                                  fontWeight: FontWeight.bold,
                                  fontSize: 20,
                                ),
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          techName,
                                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                        decoration: BoxDecoration(
                                          color: isExternal 
                                              ? Colors.orange.withValues(alpha: 0.2) 
                                              : Colors.blue.withValues(alpha: 0.2),
                                          borderRadius: BorderRadius.circular(4),
                                        ),
                                        child: Text(
                                          isExternal ? 'EXTERNAL' : 'INTERNAL',
                                          style: TextStyle(
                                            color: isExternal ? Colors.orange.shade800 : Colors.blue.shade800,
                                            fontSize: 10,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ),
                                      if (techPhone != null) ...[
                                        const SizedBox(width: 8),
                                        Text(
                                          techPhone,
                                          style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
                                        ),
                                      ],
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            if (techPhone != null)
                              IconButton(
                                icon: const Icon(Icons.call),
                                color: colorScheme.primary,
                                onPressed: () => _makePhoneCall(techPhone),
                              ),
                          ],
                        ),
                      );
                    },
                  ),

                  const SizedBox(height: 48),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
