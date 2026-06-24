import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:technician_alignment/screens/admin/technician_timeline_screen.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class TechnicianPerformanceScreen extends StatefulWidget {
  final Map<String, dynamic> user;

  const TechnicianPerformanceScreen({super.key, required this.user});

  @override
  State<TechnicianPerformanceScreen> createState() => _TechnicianPerformanceScreenState();
}

class _TechnicianPerformanceScreenState extends State<TechnicianPerformanceScreen> {
  final ApiService _apiService = ApiService();
  bool _isLoading = true;
  Map<String, dynamic>? _analyticsData;

  @override
  void initState() {
    super.initState();
    _fetchAnalytics();
  }

  Future<void> _fetchAnalytics() async {
    setState(() => _isLoading = true);
    try {
      final data = await _apiService.getTechnicianAnalytics(widget.user['id']);
      if (mounted) {
        setState(() {
          _analyticsData = data;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.performanceAndTimesheet),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _analyticsData == null
              ? Center(child: Text(AppLocalizations.of(context)!.failedToLoadAnalytics))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Header Card
                      _buildHeaderCard(colorScheme, isDark),
                      const SizedBox(height: 24),
                      
                      // Summary Metrics
                      Text(
                        AppLocalizations.of(context)!.thisWeek,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: _buildMetricCard(
                              AppLocalizations.of(context)!.jobsCompleted,
                              _analyticsData!['overview']['completedJobs'].toString(),
                              Icons.task_alt_rounded,
                              Colors.green,
                              isDark,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _buildMetricCard(
                              AppLocalizations.of(context)!.hoursWorked,
                              '${_analyticsData!['overview']['totalHoursWorkedThisWeek']}h',
                              Icons.timer_rounded,
                              Colors.blue,
                              isDark,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: _buildMetricCard(
                              AppLocalizations.of(context)!.completionRate,
                              '${_analyticsData!['overview']['completionRate']}%',
                              Icons.data_usage_rounded,
                              Colors.orange,
                              isDark,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 24),

                      // Timesheet
                      Text(
                        AppLocalizations.of(context)!.recentTimesheets,
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                      ),
                      const SizedBox(height: 12),
                      ...(_analyticsData!['timesheet'] as List).map((shift) => _buildTimesheetRow(shift, colorScheme, isDark)),
                    ],
                  ),
                ),
    );
  }

  Widget _buildHeaderCard(ColorScheme colorScheme, bool isDark) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest.withAlpha(50) : colorScheme.primaryContainer,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Row(
        children: [
          UserAvatar(
            radius: 36,
            photoUrl: widget.user['profilePhotoUrl'],
            name: widget.user['name'],
          ),
          const SizedBox(width: 20),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.user['name'] ?? 'Unknown',
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                ),
                Text(
                  widget.user['email'] ?? '',
                  style: TextStyle(color: colorScheme.onSurfaceVariant),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    const Icon(Icons.circle, color: Colors.green, size: 12),
                    const SizedBox(width: 6),
                    Text(
                      AppLocalizations.of(context)!.filterActive,
                      style: TextStyle(color: colorScheme.onSurfaceVariant, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                ElevatedButton.icon(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (context) => TechnicianTimelineScreen(
                          technicianId: widget.user['id'],
                          technicianName: widget.user['name'] ?? 'Technician',
                        ),
                      ),
                    );
                  },
                  icon: const Icon(Icons.map, size: 16),
                  label: Text(AppLocalizations.of(context)!.viewTimelineMap),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    textStyle: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricCard(String title, String value, IconData icon, Color color, bool isDark) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: isDark ? color.withAlpha(20) : color.withAlpha(30),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withAlpha(50)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 28),
          const SizedBox(height: 8),
          Text(
            value,
            style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: color),
          ),
          const SizedBox(height: 4),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w500),
          ),
        ],
      ),
    );
  }

  Widget _buildTimesheetRow(Map<String, dynamic> shift, ColorScheme colorScheme, bool isDark) {
    final date = DateTime.tryParse(shift['date'] ?? '') ?? DateTime.now();
    final punchIn = DateTime.tryParse(shift['punchIn'] ?? '') ?? DateTime.now();
    final punchOut = DateTime.tryParse(shift['punchOut'] ?? '') ?? DateTime.now();
    
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      elevation: isDark ? 0 : 1,
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: colorScheme.secondaryContainer,
            shape: BoxShape.circle,
          ),
          child: Icon(Icons.login_rounded, color: colorScheme.onSecondaryContainer),
        ),
        title: Text(
          DateFormat('MMM dd, yyyy').format(date),
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        subtitle: Text('In: ${DateFormat.jm().format(punchIn)} • Out: ${DateFormat.jm().format(punchOut)}'),
        trailing: Text(
          '${shift['durationHours']}h',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 16,
            color: colorScheme.primary,
          ),
        ),
      ),
    );
  }
}
