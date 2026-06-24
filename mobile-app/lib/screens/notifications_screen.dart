import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:technician_alignment/services/notification_service.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/job_details_screen.dart';
import 'package:technician_alignment/screens/outlet/outlet_job_detail_screen.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final NotificationService _notificationService = NotificationService();
  List<dynamic> _notifications = [];
  int _unreadCount = 0;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications() async {
    setState(() => _isLoading = true);
    try {
      final result = await _notificationService.getNotifications();
      setState(() {
        _notifications = result['data'] ?? [];
        _unreadCount = result['unreadCount'] ?? 0;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: AiTranslatedText('Failed to load notifications: $e')),
        );
      }
    }
  }

  Future<void> _markAllRead() async {
    try {
      await _notificationService.markAllAsRead();
      _loadNotifications();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: AiTranslatedText('Failed to mark as read: $e')),
        );
      }
    }
  }

  IconData _getNotificationIcon(String type) {
    switch (type) {
      case 'JobAssigned':
        return Icons.assignment;
      case 'JobReassigned':
        return Icons.swap_horiz;
      case 'OtpGenerated':
        return Icons.pin;
      case 'CodesGenerated':
        return Icons.qr_code;
      case 'ExternalOnboarded':
        return Icons.person_add;
      case 'JobCompleted':
        return Icons.check_circle;
      case 'JobUnsatisfied':
        return Icons.warning;
      case 'LowRating':
        return Icons.star_border;
      case 'JobOverdue':
        return Icons.schedule;
      case 'PunchReminder':
        return Icons.access_time;
      default:
        return Icons.notifications;
    }
  }

  Color _getNotificationColor(String type) {
    switch (type) {
      case 'JobAssigned':
      case 'JobReassigned':
        return Colors.blue;
      case 'OtpGenerated':
      case 'CodesGenerated':
        return Colors.teal;
      case 'ExternalOnboarded':
        return Colors.green;
      case 'JobCompleted':
        return Colors.green;
      case 'JobUnsatisfied':
      case 'LowRating':
        return Colors.orange;
      case 'JobOverdue':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.notifications, style: GoogleFonts.outfit(fontWeight: FontWeight.w600)),
        actions: [
          if (_unreadCount > 0)
            TextButton(
              onPressed: _markAllRead,
              child: Text(AppLocalizations.of(context)!.markAllRead, style: GoogleFonts.inter(color: Theme.of(context).colorScheme.primary)),
            ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _notifications.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.notifications_none, size: 64, color: Colors.grey[400]),
                      const SizedBox(height: 16),
                      Text(AppLocalizations.of(context)!.noNotifications, style: GoogleFonts.inter(color: Colors.grey[600], fontSize: 16)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadNotifications,
                  child: ListView.separated(
                    itemCount: _notifications.length,
                    separatorBuilder: (context, index) => const Divider(height: 1),
                    itemBuilder: (context, index) {
                      final notif = _notifications[index];
                      final isRead = notif['read'] == true;
                      final type = notif['type'] ?? 'General';
                      final createdAt = DateTime.tryParse(notif['createdAt'] ?? '');
                      final timeStr = createdAt != null
                          ? DateFormat('MMM d, h:mm a').format(createdAt.toLocal())
                          : '';

                      return ListTile(
                        tileColor: isRead ? null : Theme.of(context).colorScheme.primary.withAlpha(15),
                        leading: CircleAvatar(
                          backgroundColor: _getNotificationColor(type).withAlpha(30),
                          child: Icon(_getNotificationIcon(type), color: _getNotificationColor(type)),
                        ),
                        title: AiTranslatedText(
                          notif['title'] ?? '',
                          style: GoogleFonts.inter(
                            fontWeight: isRead ? FontWeight.normal : FontWeight.w600,
                            fontSize: 14,
                          ),
                        ),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AiTranslatedText(
                              notif['body'] ?? '',
                              style: GoogleFonts.inter(fontSize: 12, color: Colors.grey[600]),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 4),
                            AiTranslatedText(timeStr, style: GoogleFonts.inter(fontSize: 11, color: Colors.grey[400])),
                          ],
                        ),
                        onTap: () async {
                          // Mark as read on tap
                          if (!isRead) {
                            await _notificationService.markAsRead([notif['id']]);
                            _loadNotifications();
                          }
                          if (!context.mounted) return;
                          // Navigate to job if data contains jobId
                          final data = notif['data'];
                          if (data != null && data['jobId'] != null) {
                            _handleNotificationTap(data['jobId'].toString());
                          }
                        },
                      );
                    },
                  ),
                ),
    );
  }

  Future<void> _handleNotificationTap(String jobId) async {
    setState(() => _isLoading = true);
    try {
      final data = await ApiService().getJobById(jobId);
      final job = data['job'] ?? data;
      if (!mounted) return;
      setState(() => _isLoading = false);

      final role = context.read<AuthProvider>().user?['role'];
      if (role == 'outlet') {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => OutletJobDetailScreen(job: job),
          ),
        );
      } else {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => JobDetailsScreen(job: job),
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: AiTranslatedText('Failed to load job details: $e')),
        );
      }
    }
  }
}
