import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class TimelineEvent {
  final DateTime time;
  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;

  TimelineEvent({
    required this.time,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
  });
}

class TimesheetScreen extends StatefulWidget {
  const TimesheetScreen({super.key});

  @override
  State<TimesheetScreen> createState() => _TimesheetScreenState();
}

class _TimesheetScreenState extends State<TimesheetScreen> {
  bool _isLoading = true;
  String? _error;
  Map<String, dynamic>? _timesheet;

  int _selectedMonth = DateTime.now().month;
  int _selectedYear = DateTime.now().year;

  @override
  void initState() {
    super.initState();
    _fetchTimesheet();
  }

  Future<void> _fetchTimesheet() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final data = await ApiService().getTimesheet(month: _selectedMonth, year: _selectedYear);
      if (mounted) {
        setState(() {
          _timesheet = data;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  String _formatMins(int mins) {
    final h = mins ~/ 60;
    final m = mins % 60;
    return '${h}h ${m}m';
  }

  List<TimelineEvent> _getEventsForDate(String dateStr) {
    List<TimelineEvent> events = [];
    final punches = _timesheet!['punches'] as List<dynamic>? ?? [];
    final jobEntries = _timesheet!['jobEntries'] as List<dynamic>? ?? [];

    for (var punch in punches) {
      final punchInStr = punch['punchInAt'];
      if (punchInStr != null && punchInStr.startsWith(dateStr)) {
        events.add(TimelineEvent(
          time: DateTime.parse(punchInStr),
          title: 'Punch In',
          subtitle: 'Started shift',
          icon: Icons.login_rounded,
          color: Colors.blueAccent,
        ));
      }
      final punchOutStr = punch['punchOutAt'];
      if (punchOutStr != null && punchOutStr.startsWith(dateStr)) {
        events.add(TimelineEvent(
          time: DateTime.parse(punchOutStr),
          title: 'Punch Out',
          subtitle: 'Ended shift',
          icon: Icons.logout_rounded,
          color: Colors.redAccent,
        ));
      }
    }

    for (var entry in jobEntries) {
      final startTimeStr = entry['startTime'];
      if (startTimeStr != null && startTimeStr.startsWith(dateStr)) {
        final remarks = entry['remarks'] as String?;
        final job = entry['job'];
        final jobTypeName = job?['jobType']?['name'] ?? 'Task';
        final isTravel = remarks == 'Travel Time';
        
        events.add(TimelineEvent(
          time: DateTime.parse(startTimeStr),
          title: isTravel ? 'Travel Time' : jobTypeName,
          subtitle: entry['durationMins'] != null ? '${entry['durationMins']} mins' : 'Ongoing',
          icon: isTravel ? Icons.directions_car_rounded : Icons.build_circle_rounded,
          color: isTravel ? Colors.orange : Colors.green,
        ));
      }
    }

    events.sort((a, b) => a.time.compareTo(b.time));
    return events;
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(title: Text(AppLocalizations.of(context)!.timesheetActivity)),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_error != null) {
      return Scaffold(
        appBar: AppBar(title: Text(AppLocalizations.of(context)!.timesheetActivity)),
        body: Center(child: AiTranslatedText(_error!, style: const TextStyle(color: Colors.red))),
      );
    }

    final summary = _timesheet!['summary'] as Map<String, dynamic>;
    final dates = summary.keys.toList()..sort((a, b) => b.compareTo(a));

    return Scaffold(
      appBar: AppBar(
        title: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            IconButton(
              icon: const Icon(Icons.chevron_left),
              onPressed: () {
                setState(() {
                  if (_selectedMonth == 1) {
                    _selectedMonth = 12;
                    _selectedYear--;
                  } else {
                    _selectedMonth--;
                  }
                });
                _fetchTimesheet();
              },
            ),
            AiTranslatedText(
              DateFormat('MMMM yyyy').format(DateTime(_selectedYear, _selectedMonth)),
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            IconButton(
              icon: const Icon(Icons.chevron_right),
              onPressed: () {
                setState(() {
                  if (_selectedMonth == 12) {
                    _selectedMonth = 1;
                    _selectedYear++;
                  } else {
                    _selectedMonth++;
                  }
                });
                _fetchTimesheet();
              },
            ),
          ],
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: _buildChart(dates, summary),
          ),
          SliverList(
            delegate: SliverChildBuilderDelegate(
              (context, index) {
                final date = dates[index];
                final data = summary[date];
                
                final dateObj = DateTime.parse(date);
                final title = DateFormat('EEEE, MMM d').format(dateObj);
                
                final shiftMins = data['shiftMins'] ?? 0;
                final jobMins = data['jobMins'] ?? 0;
                final travelMins = data['travelMins'] ?? 0;
                
                final events = _getEventsForDate(date);

                return Container(
                  margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: Theme.of(context).colorScheme.surface,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.05),
                        blurRadius: 10,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: ExpansionTile(
                      shape: const Border(),
                      title: AiTranslatedText(
                        title,
                        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                      ),
                      subtitle: AiTranslatedText(
                        'Total: ${_formatMins(shiftMins)}',
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.primary,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      children: [
                        _buildRow(Icons.access_time_filled, 'Total Shift', _formatMins(shiftMins), Colors.blue),
                        const SizedBox(height: 8),
                        _buildRow(Icons.build_circle, 'Work Time', _formatMins(jobMins), Colors.green),
                        const SizedBox(height: 8),
                        _buildRow(Icons.directions_car, 'Travel Time', _formatMins(travelMins), Colors.orange),
                        if (events.isNotEmpty) ...[
                          const Padding(
                            padding: EdgeInsets.symmetric(vertical: 12.0),
                            child: Divider(),
                          ),
                          _buildTimeline(events),
                        ]
                      ],
                    ),
                  ),
                );
              },
              childCount: dates.length,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildChart(List<String> dates, Map<String, dynamic> summary) {
    if (dates.isEmpty) return const SizedBox.shrink();
    
    // Show all available dates for the month
    final chartDates = dates.reversed.toList();
    
    List<BarChartGroupData> barGroups = [];
    double maxMins = 0;

    for (int i = 0; i < chartDates.length; i++) {
      final date = chartDates[i];
      final data = summary[date];
      final shiftMins = (data['shiftMins'] ?? 0).toDouble();
      if (shiftMins > maxMins) maxMins = shiftMins;

      barGroups.add(
        BarChartGroupData(
          x: i,
          barRods: [
            BarChartRodData(
              toY: shiftMins / 60,
              color: Theme.of(context).colorScheme.primary,
              width: 16,
              borderRadius: BorderRadius.circular(4),
              backDrawRodData: BackgroundBarChartRodData(
                show: true,
                toY: 12, // assuming 12 hours is typical max for drawing background
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      height: 250,
      padding: const EdgeInsets.all(16),
      margin: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(AppLocalizations.of(context)!.monthlyOverview,
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 24),
          Expanded(
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: SizedBox(
                width: chartDates.length * 35.0 > MediaQuery.of(context).size.width - 64 
                       ? chartDates.length * 35.0 
                       : MediaQuery.of(context).size.width - 64,
                child: BarChart(
                  BarChartData(
                    alignment: BarChartAlignment.spaceAround,
                    maxY: (maxMins / 60) > 12 ? (maxMins / 60) + 2 : 12,
                    barTouchData: BarTouchData(enabled: false),
                    titlesData: FlTitlesData(
                      show: true,
                      bottomTitles: AxisTitles(
                        sideTitles: SideTitles(
                          showTitles: true,
                          getTitlesWidget: (value, meta) {
                            if (value.toInt() >= 0 && value.toInt() < chartDates.length) {
                              final dateObj = DateTime.parse(chartDates[value.toInt()]);
                              return Padding(
                                padding: const EdgeInsets.only(top: 8.0),
                                child: AiTranslatedText(
                                  DateFormat('d').format(dateObj),
                                  style: const TextStyle(fontSize: 10, fontWeight: FontWeight.bold),
                                ),
                              );
                            }
                            return const SizedBox.shrink();
                          },
                          reservedSize: 28,
                        ),
                      ),
                      leftTitles: const AxisTitles(
                        sideTitles: SideTitles(showTitles: false),
                      ),
                      topTitles: const AxisTitles(
                        sideTitles: SideTitles(showTitles: false),
                      ),
                      rightTitles: const AxisTitles(
                        sideTitles: SideTitles(showTitles: false),
                      ),
                    ),
                    gridData: const FlGridData(show: false),
                    borderData: FlBorderData(show: false),
                    barGroups: barGroups,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTimeline(List<TimelineEvent> events) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(AppLocalizations.of(context)!.timeline,
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 16),
        ...events.map((event) {
          final isLast = events.last == event;
          return Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Column(
                children: [
                  Container(
                    padding: const EdgeInsets.all(6),
                    decoration: BoxDecoration(
                      color: event.color.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: Icon(event.icon, size: 16, color: event.color),
                  ),
                  if (!isLast)
                    Container(
                      width: 2,
                      height: 30,
                      color: Theme.of(context).dividerColor,
                    ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(bottom: 16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          AiTranslatedText(
                            event.title,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          AiTranslatedText(
                            DateFormat('hh:mm a').format(event.time),
                            style: TextStyle(
                              fontSize: 12,
                              color: Theme.of(context).colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      AiTranslatedText(
                        event.subtitle,
                        style: TextStyle(
                          fontSize: 12,
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          );
        }),
      ],
    );
  }

  Widget _buildRow(IconData icon, String label, String value, Color color) {
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: color, size: 16),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: AiTranslatedText(
            label,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
          ),
        ),
        AiTranslatedText(
          value,
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold),
        ),
      ],
    );
  }
}
