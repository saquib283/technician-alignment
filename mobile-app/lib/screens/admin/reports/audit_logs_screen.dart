import 'package:flutter/material.dart';

class AuditLogsScreen extends StatefulWidget {
  const AuditLogsScreen({super.key});

  @override
  State<AuditLogsScreen> createState() => _AuditLogsScreenState();
}

class _AuditLogsScreenState extends State<AuditLogsScreen> {
  // Mock data for audit logs since there isn't a direct endpoint in api_service yet
  final List<Map<String, dynamic>> _mockLogs = [
    {
      'id': '1',
      'action': 'JOB_COMPLETED',
      'user': 'John Doe',
      'role': 'Technician',
      'details': 'Completed Job #J-1029 (AC Repair) at Outlet 12',
      'timestamp': DateTime.now().subtract(const Duration(minutes: 5)),
      'severity': 'info'
    },
    {
      'id': '2',
      'action': 'TICKET_REJECTED',
      'user': 'Admin Smith',
      'role': 'Admin',
      'details': 'Rejected Service Request #SR-992. Reason: Duplicate request.',
      'timestamp': DateTime.now().subtract(const Duration(minutes: 42)),
      'severity': 'warning'
    },
    {
      'id': '3',
      'action': 'USER_CREATED',
      'user': 'System',
      'role': 'System',
      'details': 'New technician account created: tech.new@example.com',
      'timestamp': DateTime.now().subtract(const Duration(hours: 2)),
      'severity': 'info'
    },
    {
      'id': '4',
      'action': 'SLA_BREACH',
      'user': 'System',
      'role': 'System',
      'details': 'Job #J-1011 exceeded 4-hour resolution SLA.',
      'timestamp': DateTime.now().subtract(const Duration(hours: 3)),
      'severity': 'error'
    },
    {
      'id': '5',
      'action': 'PUNCH_IN',
      'user': 'Sarah Smith',
      'role': 'Technician',
      'details': 'Punched in at Outlet 4.',
      'timestamp': DateTime.now().subtract(const Duration(hours: 5)),
      'severity': 'info'
    },
  ];

  Color _getSeverityColor(String severity) {
    switch (severity) {
      case 'error':
        return Colors.red;
      case 'warning':
        return Colors.orange;
      case 'info':
      default:
        return Colors.blue;
    }
  }

  IconData _getActionIcon(String action) {
    if (action.contains('JOB')) return Icons.work_outline;
    if (action.contains('TICKET')) return Icons.receipt_long;
    if (action.contains('USER')) return Icons.person_add_outlined;
    if (action.contains('SLA')) return Icons.timer_off_outlined;
    if (action.contains('PUNCH')) return Icons.access_time;
    return Icons.info_outline;
  }

  String _formatTimeAgo(DateTime time) {
    final diff = DateTime.now().difference(time);
    if (diff.inMinutes < 60) {
      return '${diff.inMinutes}m ago';
    } else if (diff.inHours < 24) {
      return '${diff.inHours}h ago';
    } else {
      return '${diff.inDays}d ago';
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('System Audit Logs', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Filter feature coming soon')));
            },
          ),
        ],
      ),
      body: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _mockLogs.length,
        separatorBuilder: (context, index) => const Divider(),
        itemBuilder: (context, index) {
          final log = _mockLogs[index];
          final severityColor = _getSeverityColor(log['severity']);

          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Timeline Node
              Column(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: severityColor.withAlpha(20),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(_getActionIcon(log['action']), color: severityColor, size: 20),
                  ),
                  if (index != _mockLogs.length - 1)
                    Container(
                      width: 2,
                      height: 50,
                      color: colorScheme.outlineVariant,
                    ),
                ],
              ),
              const SizedBox(width: 16),
              
              // Log Content
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(top: 4.0, bottom: 16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(
                            log['action'].toString().replaceAll('_', ' '),
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                          Text(
                            _formatTimeAgo(log['timestamp']),
                            style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 11),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        log['details'],
                        style: const TextStyle(fontSize: 14),
                      ),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Icon(Icons.person, size: 12, color: colorScheme.onSurfaceVariant),
                          const SizedBox(width: 4),
                          Text(
                            '${log['user']} (${log['role']})',
                            style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 11),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
