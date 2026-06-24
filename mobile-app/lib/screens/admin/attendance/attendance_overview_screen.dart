import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/screens/technician/attendance_dashboard_screen.dart';

class AttendanceOverviewScreen extends StatefulWidget {
  const AttendanceOverviewScreen({super.key});

  @override
  State<AttendanceOverviewScreen> createState() => _AttendanceOverviewScreenState();
}

class _AttendanceOverviewScreenState extends State<AttendanceOverviewScreen> {
  DateTime _currentMonth = DateTime.now();
  List<dynamic> _usersData = [];
  bool _isLoading = true;
  String? _error;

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
      final monthStr = DateFormat('yyyy-MM').format(_currentMonth);
      final data = await ApiService().getAdminAttendanceData(monthStr);
      setState(() {
        _usersData = data;
        _isLoading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _isLoading = false;
      });
    }
  }

  void _previousMonth() {
    setState(() {
      _currentMonth = DateTime(_currentMonth.year, _currentMonth.month - 1);
    });
    _fetchData();
  }

  void _nextMonth() {
    setState(() {
      _currentMonth = DateTime(_currentMonth.year, _currentMonth.month + 1);
    });
    _fetchData();
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return Center(child: Text('Error: $_error'));

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(16.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              IconButton(icon: const Icon(Icons.chevron_left), onPressed: _previousMonth),
              Text(
                DateFormat('MMMM yyyy').format(_currentMonth),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              IconButton(icon: const Icon(Icons.chevron_right), onPressed: _nextMonth),
            ],
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _fetchData,
            child: ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _usersData.length,
              itemBuilder: (context, index) {
                final user = _usersData[index];
                
                // Calculate present days
                final punches = user['punches'] as List<dynamic>? ?? [];
                final punchedDates = punches.map((p) => DateTime.parse(p['punchInAt']).toLocal().toString().split(' ')[0]).toSet();
                final presentCount = punchedDates.length;

                // Leaves
                final leaves = user['leaveRequests'] as List<dynamic>? ?? [];
                final approvedLeavesCount = leaves.where((l) => l['status'] == 'Approved').length;

                // Pending requests
                final regReqs = user['attendanceRegularisations'] as List<dynamic>? ?? [];
                final pendingReqs = leaves.where((l) => l['status'] == 'Pending').length + regReqs.where((r) => r['status'] == 'Pending').length;

                return Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  child: ExpansionTile(
                    title: Text(user['name'] ?? 'Unknown User', style: const TextStyle(fontWeight: FontWeight.bold)),
                    subtitle: Text(user['employeeId'] ?? user['email'] ?? ''),
                    leading: CircleAvatar(child: Text((user['name'] ?? 'U')[0])),
                    children: [
                      Padding(
                        padding: const EdgeInsets.all(16.0),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            _StatBox(label: 'Present', value: '$presentCount', color: Colors.green),
                            _StatBox(label: 'Leaves', value: '$approvedLeavesCount', color: Colors.blue),
                            _StatBox(label: 'Pending', value: '$pendingReqs', color: Colors.orange),
                          ],
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
                        child: SizedBox(
                          width: double.infinity,
                          child: OutlinedButton.icon(
                            icon: const Icon(Icons.calendar_month),
                            label: const AiTranslatedText('View Full Calendar'),
                            onPressed: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (context) => AttendanceDashboardScreen(
                                    technicianId: user['id'],
                                    technicianName: user['name'],
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}

class _StatBox extends StatelessWidget {
  final String label;
  final String value;
  final Color color;

  const _StatBox({required this.label, required this.value, required this.color});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: color)),
        const SizedBox(height: 4),
        AiTranslatedText(label, style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant)),
      ],
    );
  }
}
