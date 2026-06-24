import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class OperationsOverviewView extends StatelessWidget {
  final List<dynamic> jobs;
  final List<dynamic> technicians;
  final List<dynamic> outlets;
  final Widget quickActions;
  final Widget heroBanner;

  const OperationsOverviewView({
    super.key,
    required this.jobs,
    required this.technicians,
    required this.outlets,
    required this.quickActions,
    required this.heroBanner,
  });

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    // Filter active jobs only
    final activeJobs = jobs.where((j) => !['Completed', 'Cancelled'].contains(j['state'])).toList();

    // Priority Breakdown
    int urgentCount = 0;
    int highCount = 0;
    int mediumLowCount = 0;

    for (var job in activeJobs) {
      final p = job['priority']?.toString();
      if (p == 'Urgent') {
        urgentCount++;
      } else if (p == 'High') {
        highCount++;
      } else {
        mediumLowCount++;
      }
    }

    // Live Job Status Funnel
    final Map<String, int> funnel = {
      'Created': 0,
      'Assigned': 0,
      'EnRoute': 0,
      'OnSite': 0,
      'InProgress': 0,
    };
    for (var job in activeJobs) {
      final state = job['state']?.toString() ?? 'Created';
      if (funnel.containsKey(state)) {
        funnel[state] = funnel[state]! + 1;
      }
    }

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          heroBanner,
          
          quickActions,

          const SizedBox(height: 24),
          
          // Analytical Section - Dispatch & Operations Focus
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              AppLocalizations.of(context)!.operationsAndDispatch,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 16),
          
          // Live Job Status Funnel
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.2) : Colors.white,
              borderRadius: BorderRadius.circular(24),
              boxShadow: isDark ? [] : [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.03),
                  blurRadius: 10,
                  offset: const Offset(0, 5),
                )
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(AppLocalizations.of(context)!.activeJobFunnel, style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 32),
                SizedBox(
                  height: 200,
                  child: activeJobs.isEmpty
                    ? Center(child: Text(AppLocalizations.of(context)!.noActiveJobs))
                    : BarChart(
                    BarChartData(
                      alignment: BarChartAlignment.spaceAround,
                      maxY: (funnel.values.fold(0, (max, v) => v > max ? v : max)).toDouble() * 1.2,
                      barTouchData: BarTouchData(enabled: true),
                      titlesData: FlTitlesData(
                        show: true,
                        bottomTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            getTitlesWidget: (value, meta) {
                              final keys = funnel.keys.toList();
                              if (value.toInt() >= keys.length) return const SizedBox.shrink();
                              final label = keys[value.toInt()];
                              return Padding(
                                padding: const EdgeInsets.only(top: 8.0),
                                child: Text(
                                  label.length > 5 ? '${label.substring(0, 4)}.' : label, 
                                  style: const TextStyle(fontSize: 10)
                                ),
                              );
                            },
                          ),
                        ),
                        leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                        rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                      ),
                      gridData: FlGridData(show: false),
                      borderData: FlBorderData(show: false),
                      barGroups: _buildFunnelBarGroups(funnel, colorScheme),
                    ),
                  ),
                ),
              ],
            ),
          ).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1),

          // Priority Breakdown Pie Chart
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.2) : Colors.white,
              borderRadius: BorderRadius.circular(24),
              boxShadow: isDark ? [] : [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.03),
                  blurRadius: 10,
                  offset: const Offset(0, 5),
                )
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(AppLocalizations.of(context)!.activePriorityBreakdown, style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 24),
                SizedBox(
                  height: 200,
                  child: (urgentCount == 0 && highCount == 0 && mediumLowCount == 0)
                    ? Center(child: Text(AppLocalizations.of(context)!.noPriorities))
                    : PieChart(
                    PieChartData(
                      sectionsSpace: 2,
                      centerSpaceRadius: 40,
                      sections: [
                        if (urgentCount > 0)
                          PieChartSectionData(
                            color: Colors.red,
                            value: urgentCount.toDouble(),
                            title: '$urgentCount',
                            radius: 50,
                            titleStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                          ),
                        if (highCount > 0)
                          PieChartSectionData(
                            color: Colors.orange,
                            value: highCount.toDouble(),
                            title: '$highCount',
                            radius: 50,
                            titleStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                          ),
                        if (mediumLowCount > 0)
                          PieChartSectionData(
                            color: Colors.blue,
                            value: mediumLowCount.toDouble(),
                            title: '$mediumLowCount',
                            radius: 50,
                            titleStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildLegendItem(AppLocalizations.of(context)!.priorityUrgent, Colors.red),
                    const SizedBox(width: 12),
                    _buildLegendItem(AppLocalizations.of(context)!.priorityHigh, Colors.orange),
                    const SizedBox(width: 12),
                    _buildLegendItem(AppLocalizations.of(context)!.priorityNormal, Colors.blue),
                  ],
                ),
              ],
            ),
          ).animate().fadeIn(duration: 500.ms).slideY(begin: 0.1),
        ],
      ),
    );
  }

  List<BarChartGroupData> _buildFunnelBarGroups(Map<String, int> funnel, ColorScheme colorScheme) {
    int i = 0;
    return funnel.entries.map((entry) {
      final group = BarChartGroupData(
        x: i,
        barRods: [
          BarChartRodData(
            toY: entry.value.toDouble(),
            color: Colors.teal,
            width: 16,
            borderRadius: BorderRadius.circular(4),
          ),
        ],
      );
      i++;
      return group;
    }).toList();
  }

  Widget _buildLegendItem(String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 12, height: 12, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(fontSize: 12)),
      ],
    );
  }
}
