import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter_animate/flutter_animate.dart';

class SubAdminOverviewView extends StatelessWidget {
  final List<dynamic> jobs;
  final List<dynamic> technicians;
  final List<dynamic> outlets;
  final Widget quickActions;
  final Widget heroBanner;

  const SubAdminOverviewView({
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

    // Aggregate Outlet Workload
    final Map<String, int> outletWorkload = {};
    for (var job in jobs) {
      final outletName = job['outlet']?['name'] ?? 'Unknown';
      outletWorkload[outletName] = (outletWorkload[outletName] ?? 0) + 1;
    }
    
    // Sort and get top 5
    final sortedOutlets = outletWorkload.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    final topOutlets = sortedOutlets.take(5).toList();

    // Technician Utilization
    int activeTechs = 0;
    int idleTechs = 0;
    for (var tech in technicians) {
      final assignedJobs = tech['assignedJobs'] as List? ?? [];
      if (assignedJobs.isNotEmpty) {
        activeTechs++;
      } else {
        idleTechs++;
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
          
          // Analytical Section - Regional Focus
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              'Regional Analytics',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 16),
          
          // Outlet Workload Bar Chart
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
                Text('Top Outlets Workload', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 32),
                SizedBox(
                  height: 200,
                  child: topOutlets.isEmpty
                    ? const Center(child: Text('No job data available for outlets'))
                    : BarChart(
                    BarChartData(
                      alignment: BarChartAlignment.spaceAround,
                      maxY: (topOutlets.fold(0, (max, entry) => entry.value > max ? entry.value : max)).toDouble() * 1.2,
                      barTouchData: BarTouchData(enabled: true),
                      titlesData: FlTitlesData(
                        show: true,
                        bottomTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            getTitlesWidget: (value, meta) {
                              if (value.toInt() >= topOutlets.length) return const SizedBox.shrink();
                              final label = topOutlets[value.toInt()].key;
                              return Padding(
                                padding: const EdgeInsets.only(top: 8.0),
                                child: Text(
                                  label.length > 6 ? '${label.substring(0, 5)}.' : label, 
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
                      barGroups: _buildOutletBarGroups(topOutlets, colorScheme),
                    ),
                  ),
                ),
              ],
            ),
          ).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1),

          // Technician Utilization Pie Chart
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
                Text('Technician Utilization', style: TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 24),
                SizedBox(
                  height: 200,
                  child: (activeTechs == 0 && idleTechs == 0)
                    ? const Center(child: Text('No technician data available'))
                    : PieChart(
                    PieChartData(
                      sectionsSpace: 2,
                      centerSpaceRadius: 40,
                      sections: [
                        if (activeTechs > 0)
                          PieChartSectionData(
                            color: Colors.green,
                            value: activeTechs.toDouble(),
                            title: '$activeTechs',
                            radius: 50,
                            titleStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                          ),
                        if (idleTechs > 0)
                          PieChartSectionData(
                            color: Colors.grey,
                            value: idleTechs.toDouble(),
                            title: '$idleTechs',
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
                    _buildLegendItem('Active', Colors.green),
                    const SizedBox(width: 16),
                    _buildLegendItem('Idle', Colors.grey),
                  ],
                ),
              ],
            ),
          ).animate().fadeIn(duration: 500.ms).slideY(begin: 0.1),
        ],
      ),
    );
  }

  List<BarChartGroupData> _buildOutletBarGroups(List<MapEntry<String, int>> topOutlets, ColorScheme colorScheme) {
    int i = 0;
    return topOutlets.map((entry) {
      final group = BarChartGroupData(
        x: i,
        barRods: [
          BarChartRodData(
            toY: entry.value.toDouble(),
            color: Colors.orange,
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
