import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/screens/technician/apply_leave_screen.dart';
import 'package:technician_alignment/screens/technician/request_regularisation_screen.dart';
import 'package:technician_alignment/screens/attendance_screen.dart';

class AttendanceDashboardScreen extends StatefulWidget {
  final String? technicianId;
  final String? technicianName;

  const AttendanceDashboardScreen({super.key, this.technicianId, this.technicianName});

  @override
  State<AttendanceDashboardScreen> createState() => _AttendanceDashboardScreenState();
}

class _AttendanceDashboardScreenState extends State<AttendanceDashboardScreen> {
  DateTime _currentMonth = DateTime.now();
  Map<String, dynamic>? _attendanceData;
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
      final data = await ApiService().getAttendanceCalendar(monthStr, userId: widget.technicianId);
      setState(() {
        _attendanceData = data;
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
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: colorScheme.surface,
      appBar: AppBar(
        title: AiTranslatedText(widget.technicianName != null ? "${widget.technicianName}'s Attendance" : 'Attendance & Leave'),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text('Error: $_error'))
              : RefreshIndicator(
                  onRefresh: _fetchData,
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _buildSummaryCards(),
                        const SizedBox(height: 24),
                        _buildCalendarControls(),
                        const SizedBox(height: 16),
                        _buildCalendarGrid(),
                        const SizedBox(height: 24),
                        if (widget.technicianId == null) _buildActionButtons(context),
                      ],
                    ),
                  ),
                ),
    );
  }

  Widget _buildSummaryCards() {
    // Process data to count punches and leaves
    int presentCount = 0;
    int leaveCount = 0;
    int regularisationPending = 0;

    if (_attendanceData != null) {
      final punches = _attendanceData!['punches'] as List<dynamic>? ?? [];
      // Count unique days with punches
      final punchedDates = punches.map((p) => DateTime.parse(p['punchInAt']).toLocal().toString().split(' ')[0]).toSet();
      presentCount = punchedDates.length;

      final leaves = _attendanceData!['leaves'] as List<dynamic>? ?? [];
      leaveCount = leaves.where((l) => l['status'] == 'Approved').length;

      final regularisations = _attendanceData!['regularisations'] as List<dynamic>? ?? [];
      regularisationPending = regularisations.where((r) => r['status'] == 'Pending').length;
    }

    return Row(
      children: [
        Expanded(child: _SummaryCard(title: 'Present', value: '$presentCount', icon: Icons.check_circle_outline, color: Colors.green)),
        const SizedBox(width: 8),
        Expanded(child: _SummaryCard(title: 'Leaves', value: '$leaveCount', icon: Icons.beach_access, color: Colors.blue)),
        const SizedBox(width: 8),
        Expanded(child: _SummaryCard(title: 'Pending', value: '$regularisationPending', icon: Icons.pending_actions, color: Colors.orange)),
      ],
    );
  }

  Widget _buildCalendarControls() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        IconButton(icon: const Icon(Icons.chevron_left), onPressed: _previousMonth),
        Text(
          DateFormat('MMMM yyyy').format(_currentMonth),
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        IconButton(icon: const Icon(Icons.chevron_right), onPressed: _nextMonth),
      ],
    );
  }

  Widget _buildCalendarGrid() {
    final firstDayOfMonth = DateTime(_currentMonth.year, _currentMonth.month, 1);
    final lastDayOfMonth = DateTime(_currentMonth.year, _currentMonth.month + 1, 0);
    final daysInMonth = lastDayOfMonth.day;
    final firstWeekday = firstDayOfMonth.weekday; // 1 = Monday, 7 = Sunday
    
    // Adjust weekday so Sunday is 0 for the grid
    final startOffset = firstWeekday == 7 ? 0 : firstWeekday;
    
    final colorScheme = Theme.of(context).colorScheme;
    final daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: colorScheme.outlineVariant.withValues(alpha: 0.3)),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: daysOfWeek.map((day) => Text(day, style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.onSurfaceVariant))).toList(),
          ),
          const SizedBox(height: 8),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: startOffset + daysInMonth,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 7,
              childAspectRatio: 1.0,
            ),
            itemBuilder: (context, index) {
              if (index < startOffset) {
                return const SizedBox();
              }
              final day = index - startOffset + 1;
              final currentDate = DateTime(_currentMonth.year, _currentMonth.month, day);
              
              // Determine status
              bool isPresent = false;
              bool isOnLeave = false;
              bool isPendingReg = false;
              
              if (_attendanceData != null) {
                final dateStr = DateFormat('yyyy-MM-dd').format(currentDate);
                
                final punches = _attendanceData!['punches'] as List<dynamic>? ?? [];
                isPresent = punches.any((p) => DateTime.parse(p['punchInAt']).toLocal().toString().startsWith(dateStr));
                
                final regularisations = _attendanceData!['regularisations'] as List<dynamic>? ?? [];
                isPendingReg = regularisations.any((r) => r['status'] == 'Pending' && DateTime.parse(r['date']).toLocal().toString().startsWith(dateStr));
                
                final leaves = _attendanceData!['leaves'] as List<dynamic>? ?? [];
                for (var leave in leaves) {
                  final start = DateTime.parse(leave['startDate']).toLocal();
                  final end = DateTime.parse(leave['endDate']).toLocal();
                  // Reset hours to compare dates easily
                  final startDate = DateTime(start.year, start.month, start.day);
                  final endDate = DateTime(end.year, end.month, end.day);
                  if (currentDate.isAfter(startDate.subtract(const Duration(days: 1))) && currentDate.isBefore(endDate.add(const Duration(days: 1)))) {
                    if (leave['status'] == 'Approved') isOnLeave = true;
                  }
                }
              }

              Color? dotColor;
              
              if (isOnLeave) {
                dotColor = Colors.blue;
              } else if (isPresent) {
                dotColor = Colors.green;
              } else if (isPendingReg) {
                dotColor = Colors.orange;
              } else if (currentDate.isBefore(DateTime(DateTime.now().year, DateTime.now().month, DateTime.now().day)) && currentDate.weekday != DateTime.sunday) {
                // Past date (not Sunday) with no punch or leave is Absent
                dotColor = Colors.red;
              }

              final isToday = currentDate.day == DateTime.now().day && currentDate.month == DateTime.now().month && currentDate.year == DateTime.now().year;

              return Container(
                margin: const EdgeInsets.all(2),
                decoration: BoxDecoration(
                  color: isToday ? colorScheme.primary : (dotColor?.withValues(alpha: 0.15) ?? Colors.transparent),
                  shape: BoxShape.circle,
                  border: isToday ? null : Border.all(color: dotColor?.withValues(alpha: 0.5) ?? Colors.transparent, width: 1),
                ),
                child: Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        '$day', 
                        style: TextStyle(
                          color: isToday ? colorScheme.onPrimary : (dotColor ?? colorScheme.onSurface), 
                          fontWeight: (isToday || dotColor != null) ? FontWeight.bold : FontWeight.w500
                        )
                      ),
                      const SizedBox(height: 2),
                      if (dotColor != null)
                        Text(
                          isOnLeave ? 'L' : isPresent ? 'P' : isPendingReg ? 'R' : 'A',
                          style: TextStyle(
                            fontSize: 9,
                            fontWeight: FontWeight.bold,
                            color: isToday ? colorScheme.onPrimary : dotColor,
                          )
                        )
                      else
                        const SizedBox(height: 12),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Column(
      children: [
        FilledButton.icon(
          onPressed: () {
            Navigator.push(context, MaterialPageRoute(builder: (_) => const AttendanceScreen())).then((_) => _fetchData());
          },
          icon: const Icon(Icons.camera_alt),
          label: const AiTranslatedText('Daily Punch In/Out'),
          style: FilledButton.styleFrom(
            minimumSize: const Size(double.infinity, 50),
            backgroundColor: colorScheme.secondary,
          ),
        ),
        const SizedBox(height: 12),
        FilledButton.icon(
          onPressed: () {
            Navigator.push(context, MaterialPageRoute(builder: (_) => const ApplyLeaveScreen())).then((_) => _fetchData());
          },
          icon: const Icon(Icons.event_note),
          label: const AiTranslatedText('Apply for Leave'),
          style: FilledButton.styleFrom(
            minimumSize: const Size(double.infinity, 50),
          ),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: () {
            Navigator.push(context, MaterialPageRoute(builder: (_) => const RequestRegularisationScreen())).then((_) => _fetchData());
          },
          icon: const Icon(Icons.update),
          label: const AiTranslatedText('Request Regularisation'),
          style: OutlinedButton.styleFrom(
            minimumSize: const Size(double.infinity, 50),
          ),
        ),
      ],
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final Color color;

  const _SummaryCard({
    required this.title,
    required this.value,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 28),
          const SizedBox(height: 8),
          Text(value, style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: colorScheme.onSurface)),
          Text(title, style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}
