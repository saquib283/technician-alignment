import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class PendingRequestsTab extends StatefulWidget {
  const PendingRequestsTab({super.key});

  @override
  State<PendingRequestsTab> createState() => _PendingRequestsTabState();
}

class _PendingRequestsTabState extends State<PendingRequestsTab> {
  bool _isLoading = true;
  String? _error;
  List<Map<String, dynamic>> _pendingRequests = []; // Combined list of leaves and regularisations

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      // Fetch data for current and past month to cover pending requests
      final currentMonthStr = DateFormat('yyyy-MM').format(DateTime.now());
      final lastMonthStr = DateFormat('yyyy-MM').format(DateTime.now().subtract(const Duration(days: 30)));
      
      final dataCurrent = await ApiService().getAdminAttendanceData(currentMonthStr);
      final dataLast = await ApiService().getAdminAttendanceData(lastMonthStr);

      final List<Map<String, dynamic>> combined = [];

      void extractPending(List<dynamic> data) {
        for (var user in data) {
          final leaves = user['leaveRequests'] as List<dynamic>? ?? [];
          for (var leave in leaves) {
            if (leave['status'] == 'Pending') {
              combined.add({
                'type': 'leave',
                'user': user,
                'data': leave,
              });
            }
          }

          final regs = user['attendanceRegularisations'] as List<dynamic>? ?? [];
          for (var reg in regs) {
            if (reg['status'] == 'Pending') {
              combined.add({
                'type': 'regularisation',
                'user': user,
                'data': reg,
              });
            }
          }
        }
      }

      extractPending(dataCurrent);
      extractPending(dataLast);

      // Deduplicate by ID
      final Map<String, Map<String, dynamic>> uniqueMap = {};
      for (var req in combined) {
        uniqueMap[req['data']['id']] = req;
      }

      setState(() {
        _pendingRequests = uniqueMap.values.toList();
        // Sort by date created (descending)
        _pendingRequests.sort((a, b) => DateTime.parse(b['data']['createdAt']).compareTo(DateTime.parse(a['data']['createdAt'])));
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
    }
  }

  Future<void> _actionRequest(String id, String type, String status) async {
    setState(() => _isLoading = true);
    try {
      if (type == 'leave') {
        await ApiService().actionLeaveRequest(id, status);
      } else {
        await ApiService().actionRegularisationRequest(id, status);
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Request $status successfully')));
      _fetchData();
    } catch (e) {
      if (!mounted) return;
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return Center(child: Text('Error: $_error'));

    if (_pendingRequests.isEmpty) {
      return const Center(child: AiTranslatedText('No pending requests'));
    }

    return RefreshIndicator(
      onRefresh: _fetchData,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: _pendingRequests.length,
        itemBuilder: (context, index) {
          final req = _pendingRequests[index];
          final type = req['type']; // 'leave' or 'regularisation'
          final user = req['user'];
          final data = req['data'];

          return Card(
            margin: const EdgeInsets.only(bottom: 16),
            child: Padding(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(user['name'] ?? 'Unknown User', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: type == 'leave' ? Colors.blue.withValues(alpha: 0.1) : Colors.purple.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          type == 'leave' ? 'Leave' : 'Regularisation',
                          style: TextStyle(
                            color: type == 'leave' ? Colors.blue : Colors.purple,
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  if (type == 'leave') ...[
                    Text('Type: ${data['type']}'),
                    Text('From: ${DateFormat('MMM d, yyyy').format(DateTime.parse(data['startDate']).toLocal())}'),
                    Text('To: ${DateFormat('MMM d, yyyy').format(DateTime.parse(data['endDate']).toLocal())}'),
                  ] else ...[
                    Text('Date: ${DateFormat('MMM d, yyyy').format(DateTime.parse(data['date']).toLocal())}'),
                    if (data['requestedPunchInAt'] != null)
                      Text('Req In: ${DateFormat('hh:mm a').format(DateTime.parse(data['requestedPunchInAt']).toLocal())}'),
                    if (data['requestedPunchOutAt'] != null)
                      Text('Req Out: ${DateFormat('hh:mm a').format(DateTime.parse(data['requestedPunchOutAt']).toLocal())}'),
                  ],
                  const SizedBox(height: 8),
                  Text('Reason: ${data['reason']}', style: const TextStyle(fontStyle: FontStyle.italic)),
                  const SizedBox(height: 16),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      OutlinedButton(
                        onPressed: () => _actionRequest(data['id'], type, 'Rejected'),
                        style: OutlinedButton.styleFrom(foregroundColor: Colors.red),
                        child: const Text('Reject'),
                      ),
                      const SizedBox(width: 8),
                      FilledButton(
                        onPressed: () => _actionRequest(data['id'], type, 'Approved'),
                        style: FilledButton.styleFrom(backgroundColor: Colors.green),
                        child: const Text('Approve'),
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
}
