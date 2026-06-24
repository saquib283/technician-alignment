import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:flutter_animate/flutter_animate.dart';

class AdminOverviewView extends StatelessWidget {
  final List<dynamic> jobs;
  final List<dynamic> technicians;
  final List<dynamic> outlets;
  final Widget quickActions;
  final Widget heroBanner;

  const AdminOverviewView({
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

    // --- Data Aggregation ---

    // 1. Performance
    double avgResolutionHours = 0;
    int completedCount = 0;
    int cancelledCount = 0;
    int activeCount = 0;

    for (var job in jobs) {
      final state = job['state']?.toString();
      if (state == 'Completed') {
        completedCount++;
        final start = DateTime.tryParse(job['createdAt']?.toString() ?? '');
        final end = DateTime.tryParse(job['updatedAt']?.toString() ?? job['completedAt']?.toString() ?? '');
        if (start != null && end != null) {
          avgResolutionHours += end.difference(start).inHours;
        }
      } else if (state == 'Cancelled') {
        cancelledCount++;
      } else {
        activeCount++;
      }
    }
    if (completedCount > 0) avgResolutionHours /= completedCount;

    // 2. Technicians
    Map<String, int> techJobsCompleted = {};
    for (var job in jobs) {
      if (job['state'] == 'Completed') {
        final techName = job['technician']?['name'];
        if (techName != null) {
          techJobsCompleted[techName] = (techJobsCompleted[techName] ?? 0) + 1;
        }
      }
    }
    final sortedTechs = techJobsCompleted.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
    final topTechs = sortedTechs.take(3).toList();

    int techTransit = 0;
    int techOnSite = 0;
    int techIdle = 0;
    for (var tech in technicians) {
      final assigned = tech['assignedJobs'] as List? ?? [];
      if (assigned.isEmpty) {
        techIdle++;
      } else {
        final state = assigned[0]['state']?.toString();
        if (state == 'EnRoute') techTransit++;
        else techOnSite++;
      }
    }

    // 3. Outlets & Escalation
    Map<String, int> outletWorkload = {};
    int urgentCount = 0;
    int highCount = 0;
    int normalCount = 0;
    for (var job in jobs) {
      final outletName = job['outlet']?['name'] ?? 'Unknown';
      outletWorkload[outletName] = (outletWorkload[outletName] ?? 0) + 1;
      
      final p = job['priority']?.toString();
      if (p == 'Urgent') urgentCount++;
      else if (p == 'High') highCount++;
      else normalCount++;
    }
    final sortedOutlets = outletWorkload.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
    final topOutlets = sortedOutlets.take(5).toList();

    // 4. Activity
    final recentJobs = List<dynamic>.from(jobs);
    recentJobs.sort((a, b) {
      final aTime = DateTime.tryParse(a['updatedAt']?.toString() ?? a['createdAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0);
      final bTime = DateTime.tryParse(b['updatedAt']?.toString() ?? b['createdAt']?.toString() ?? '') ?? DateTime.fromMillisecondsSinceEpoch(0);
      return bTime.compareTo(aTime);
    });
    final topRecent = recentJobs.take(5).toList();

    final upcomingJobs = jobs.where((j) {
      if (j['state'] == 'Completed' || j['state'] == 'Cancelled') return false;
      final start = DateTime.tryParse(j['scheduledStart']?.toString() ?? '');
      if (start != null && start.isAfter(DateTime.now())) return true;
      return false;
    }).toList();


    // --- Advanced Analytics Data ---

    // A. Workforce Optimization
    Map<String, int> jobTypesDemand = {};
    for (var job in jobs) {
      final type = job['jobType']?['name'] ?? 'Other';
      jobTypesDemand[type] = (jobTypesDemand[type] ?? 0) + 1;
    }
    
    Map<String, int> jobTypesSupply = {};
    for (var tech in technicians) {
      final skills = tech['skills'] as List<dynamic>? ?? [];
      for (var skill in skills) {
        final typeName = skill['jobType']?['name'];
        if (typeName != null) {
          jobTypesSupply[typeName] = (jobTypesSupply[typeName] ?? 0) + 1;
        }
      }
    }

    Map<int, int> peakLoadsByHour = {};
    for(int i = 0; i < 24; i++) peakLoadsByHour[i] = 0;
    for (var job in jobs) {
      final timeStr = job['createdAt']?.toString() ?? '';
      final parsed = DateTime.tryParse(timeStr);
      if(parsed != null) {
        peakLoadsByHour[parsed.hour] = peakLoadsByHour[parsed.hour]! + 1;
      }
    }

    // B. Compliance & Punctuality
    int punctualCount = 0;
    int lateCount = 0;
    int geofenceAnomalies = 0;
    
    for (var job in jobs) {
      // Geofence anomalies not currently tracked in backend, default to 0
      
      final state = job['state']?.toString();
      if(state == 'Completed' || state == 'InProgress' || state == 'OnSite') {
        final start = DateTime.tryParse(job['scheduledStart']?.toString() ?? '');
        final actual = DateTime.tryParse(job['updatedAt']?.toString() ?? job['completedAt']?.toString() ?? '');
        if(start != null && actual != null) {
           if(actual.difference(start).inMinutes > 30) lateCount++;
           else punctualCount++;
        } else {
          punctualCount++;
        }
      }
    }

    // C. Time Estimation Variance
    List<Map<String, dynamic>> varianceData = [];
    final completedJobsForVariance = jobs.where((j) => j['state'] == 'Completed').toList();
    for(var job in completedJobsForVariance.take(5)) {
      final sStart = DateTime.tryParse(job['scheduledStart']?.toString() ?? '');
      final sEnd = DateTime.tryParse(job['scheduledEnd']?.toString() ?? '');
      final cStart = DateTime.tryParse(job['createdAt']?.toString() ?? '');
      final cEnd = DateTime.tryParse(job['updatedAt']?.toString() ?? job['completedAt']?.toString() ?? '');
      
      double estHours = 0;
      double actHours = 0;
      if(sStart != null && sEnd != null) estHours = sEnd.difference(sStart).inMinutes / 60.0;
      if(cStart != null && cEnd != null) actHours = cEnd.difference(cStart).inMinutes / 60.0;
      
      if(estHours > 0 || actHours > 0) {
        varianceData.add({
          'name': job['jobType']?['name'] ?? 'Job',
          'est': estHours,
          'act': actHours,
        });
      }
    }

    // --- Build UI ---
    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          heroBanner,
          quickActions,
          const SizedBox(height: 24),
          
          _buildSectionTitle(context, 'Performance & SLA'),
          _buildPerformanceSection(context, colorScheme, isDark, avgResolutionHours, completedCount, cancelledCount, activeCount).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Technician Insights'),
          _buildTechnicianSection(context, colorScheme, isDark, topTechs, techIdle, techTransit, techOnSite).animate().fadeIn(duration: 400.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Workforce Optimization & Skills'),
          _buildWorkforceSection(context, colorScheme, isDark, jobTypesDemand, jobTypesSupply, peakLoadsByHour).animate().fadeIn(duration: 500.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Outlet & Regional Health'),
          _buildOutletsSection(context, colorScheme, isDark, topOutlets, urgentCount, highCount, normalCount).animate().fadeIn(duration: 500.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Compliance & Punctuality'),
          _buildComplianceSection(context, colorScheme, isDark, punctualCount, lateCount, geofenceAnomalies, jobs.length).animate().fadeIn(duration: 600.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Time Estimation Variance'),
          _buildVarianceSection(context, colorScheme, isDark, varianceData).animate().fadeIn(duration: 600.ms).slideY(begin: 0.1),

          _buildSectionTitle(context, 'Activity Summaries'),
          _buildActivitySection(context, colorScheme, isDark, topRecent, upcomingJobs).animate().fadeIn(duration: 700.ms).slideY(begin: 0.1),

          const SizedBox(height: 40),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(BuildContext context, String title) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
      child: Text(
        title,
        style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildCardContainer(ColorScheme colorScheme, bool isDark, Widget child) {
    return Container(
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
      child: child,
    );
  }

  Widget _buildPerformanceSection(BuildContext context, ColorScheme colorScheme, bool isDark, double avgResHours, int completed, int cancelled, int active) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Average Resolution Time', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 8),
        Row(
          crossAxisAlignment: CrossAxisAlignment.baseline,
          textBaseline: TextBaseline.alphabetic,
          children: [
            Text('${avgResHours.toStringAsFixed(1)}', style: TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: colorScheme.primary)),
            const SizedBox(width: 4),
            Text('Hours', style: TextStyle(fontWeight: FontWeight.w600)),
          ],
        ),
        const Divider(height: 32),
        Text('Job Success Rate', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 24),
        SizedBox(
          height: 180,
          child: PieChart(
            PieChartData(
              sectionsSpace: 2,
              centerSpaceRadius: 40,
              sections: [
                if (completed > 0) PieChartSectionData(color: Colors.green, value: completed.toDouble(), title: '$completed', radius: 45, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                if (active > 0) PieChartSectionData(color: Colors.blue, value: active.toDouble(), title: '$active', radius: 45, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                if (cancelled > 0) PieChartSectionData(color: Colors.red, value: cancelled.toDouble(), title: '$cancelled', radius: 45, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _legendItem('Completed', Colors.green),
            const SizedBox(width: 12),
            _legendItem('Active', Colors.blue),
            const SizedBox(width: 12),
            _legendItem('Cancelled', Colors.red),
          ],
        ),
      ],
    ));
  }

  Widget _buildTechnicianSection(BuildContext context, ColorScheme colorScheme, bool isDark, List<MapEntry<String, int>> topTechs, int idle, int transit, int onsite) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Resource Availability', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceAround,
          children: [
            _statItem(idle.toString(), 'Idle', Colors.grey),
            _statItem(transit.toString(), 'Transit', Colors.blue),
            _statItem(onsite.toString(), 'On Site', Colors.green),
          ],
        ),
        const Divider(height: 32),
        Text('Top Performers', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 16),
        if (topTechs.isEmpty) const Text('No completed jobs yet.')
        else ...topTechs.asMap().entries.map((entry) {
          int index = entry.key;
          var tech = entry.value;
          return ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              backgroundColor: index == 0 ? Colors.amber : (index == 1 ? Colors.grey.shade400 : Colors.brown.shade300),
              child: Text('${index + 1}', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
            title: Text(tech.key, style: TextStyle(fontWeight: FontWeight.w600)),
            trailing: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
              decoration: BoxDecoration(color: colorScheme.primaryContainer, borderRadius: BorderRadius.circular(20)),
              child: Text('${tech.value} Jobs', style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.onPrimaryContainer, fontSize: 12)),
            ),
          );
        }),
      ],
    ));
  }

  Widget _buildWorkforceSection(BuildContext context, ColorScheme colorScheme, bool isDark, Map<String, int> jobTypesDemand, Map<String, int> jobTypesSupply, Map<int, int> peakLoadsByHour) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Skill Utilization Gap', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 32),
        SizedBox(
          height: 180,
          child: jobTypesDemand.isEmpty ? const Center(child: Text('No data')) : BarChart(
            BarChartData(
              alignment: BarChartAlignment.spaceAround,
              maxY: (jobTypesDemand.values.fold(0, (max, v) => v > max ? v : max)).toDouble() * 1.5,
              barTouchData: BarTouchData(enabled: true),
              titlesData: FlTitlesData(
                show: true,
                bottomTitles: AxisTitles(
                  sideTitles: SideTitles(
                    showTitles: true,
                    getTitlesWidget: (value, meta) {
                      final keys = jobTypesDemand.keys.toList();
                      if (value.toInt() >= keys.length) return const SizedBox.shrink();
                      final label = keys[value.toInt()];
                      return Padding(
                        padding: const EdgeInsets.only(top: 8.0),
                        child: Text(label.length > 5 ? '${label.substring(0, 4)}.' : label, style: const TextStyle(fontSize: 10)),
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
              barGroups: jobTypesDemand.entries.toList().asMap().entries.map((entry) {
                final typeName = entry.value.key;
                final demand = entry.value.value.toDouble();
                final supply = (jobTypesSupply[typeName] ?? 0).toDouble();
                return BarChartGroupData(
                  x: entry.key,
                  barRods: [
                    BarChartRodData(toY: demand, color: Colors.orange, width: 8, borderRadius: BorderRadius.circular(2)),
                    BarChartRodData(toY: supply, color: Colors.green, width: 8, borderRadius: BorderRadius.circular(2)),
                  ],
                );
              }).toList(),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _legendItem('Demand', Colors.orange),
            const SizedBox(width: 12),
            _legendItem('Supply', Colors.green),
          ],
        ),
        const Divider(height: 32),
        Text('Peak Load Heatmap (By Hour)', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 24),
        SizedBox(
          height: 100,
          child: BarChart(
            BarChartData(
              alignment: BarChartAlignment.spaceBetween,
              maxY: (peakLoadsByHour.values.fold(0, (max, v) => v > max ? v : max)).toDouble() * 1.2,
              titlesData: FlTitlesData(
                show: true,
                bottomTitles: AxisTitles(
                  sideTitles: SideTitles(
                    showTitles: true,
                    interval: 6,
                    getTitlesWidget: (value, meta) => Padding(
                      padding: const EdgeInsets.only(top: 8.0),
                      child: Text('${value.toInt()}h', style: const TextStyle(fontSize: 10)),
                    ),
                  ),
                ),
                leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                topTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
                rightTitles: AxisTitles(sideTitles: SideTitles(showTitles: false)),
              ),
              gridData: FlGridData(show: false),
              borderData: FlBorderData(show: false),
              barGroups: peakLoadsByHour.entries.map((entry) {
                return BarChartGroupData(
                  x: entry.key,
                  barRods: [BarChartRodData(toY: entry.value.toDouble(), color: colorScheme.primary.withValues(alpha: entry.value > 0 ? 1 : 0.2), width: 6, borderRadius: BorderRadius.zero)],
                );
              }).toList(),
            ),
          ),
        ),
      ],
    ));
  }

  Widget _buildOutletsSection(BuildContext context, ColorScheme colorScheme, bool isDark, List<MapEntry<String, int>> topOutlets, int urgent, int high, int normal) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('High-Volume Outlets', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 32),
        SizedBox(
          height: 180,
          child: topOutlets.isEmpty
            ? const Center(child: Text('No job data available'))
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
                        child: Text(label.length > 6 ? '${label.substring(0, 5)}.' : label, style: const TextStyle(fontSize: 10)),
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
              barGroups: topOutlets.asMap().entries.map((entry) {
                return BarChartGroupData(
                  x: entry.key,
                  barRods: [BarChartRodData(toY: entry.value.value.toDouble(), color: colorScheme.primary, width: 16, borderRadius: BorderRadius.circular(4))],
                );
              }).toList(),
            ),
          ),
        ),
        const Divider(height: 32),
        Text('Escalation Rate (Priority)', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 24),
        SizedBox(
          height: 160,
          child: PieChart(
            PieChartData(
              sectionsSpace: 2,
              centerSpaceRadius: 35,
              sections: [
                if (urgent > 0) PieChartSectionData(color: Colors.red, value: urgent.toDouble(), title: '$urgent', radius: 40, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                if (high > 0) PieChartSectionData(color: Colors.orange, value: high.toDouble(), title: '$high', radius: 40, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                if (normal > 0) PieChartSectionData(color: Colors.blue, value: normal.toDouble(), title: '$normal', radius: 40, titleStyle: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _legendItem('Urgent', Colors.red),
            const SizedBox(width: 12),
            _legendItem('High', Colors.orange),
            const SizedBox(width: 12),
            _legendItem('Normal', Colors.blue),
          ],
        ),
      ],
    ));
  }

  Widget _buildComplianceSection(BuildContext context, ColorScheme colorScheme, bool isDark, int punctual, int lateCount, int anomalies, int totalJobs) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Punctuality & SLA Compliance', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 24),
        Row(
          children: [
            Expanded(
              child: SizedBox(
                height: 140,
                child: PieChart(
                  PieChartData(
                    sectionsSpace: 2,
                    centerSpaceRadius: 25,
                    sections: [
                      if (punctual == 0 && lateCount == 0)
                        PieChartSectionData(color: Colors.grey, value: 1, title: 'No Data', radius: 30, titleStyle: const TextStyle(fontSize: 10, color: Colors.white))
                      else ...[
                        if (punctual > 0) PieChartSectionData(color: Colors.green, value: punctual.toDouble(), title: '$punctual', radius: 30, titleStyle: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                        if (lateCount > 0) PieChartSectionData(color: Colors.redAccent, value: lateCount.toDouble(), title: '$lateCount', radius: 30, titleStyle: const TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
                      ]
                    ],
                  ),
                ),
              ),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _legendItem('On Time', Colors.green),
                  const SizedBox(height: 8),
                  _legendItem('Late / Breached', Colors.redAccent),
                ],
              ),
            )
          ],
        ),
        const Divider(height: 32),
        Text('Geofence Anomalies', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: Colors.redAccent.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(16)),
          child: Row(
            children: [
              Icon(Icons.location_off_rounded, color: Colors.redAccent, size: 32),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('$anomalies Jobs', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 20, color: Colors.redAccent)),
                    Text('Checked in outside outlet geofence', style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant)),
                  ],
                ),
              )
            ],
          ),
        ),
      ],
    ));
  }

  Widget _buildVarianceSection(BuildContext context, ColorScheme colorScheme, bool isDark, List<Map<String, dynamic>> varianceData) {
    return _buildCardContainer(colorScheme, isDark, Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Time Estimation Variance (Recent)', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
        const SizedBox(height: 32),
        SizedBox(
          height: 180,
          child: varianceData.isEmpty ? const Center(child: Text('No data')) : BarChart(
            BarChartData(
              alignment: BarChartAlignment.spaceAround,
              maxY: (varianceData.fold(0.0, (max, v) => v['act'] > max ? v['act'] : (v['est'] > max ? v['est'] : max))) * 1.5,
              barTouchData: BarTouchData(enabled: true),
              titlesData: FlTitlesData(
                show: true,
                bottomTitles: AxisTitles(
                  sideTitles: SideTitles(
                    showTitles: true,
                    getTitlesWidget: (value, meta) {
                      if (value.toInt() >= varianceData.length) return const SizedBox.shrink();
                      final label = varianceData[value.toInt()]['name'];
                      return Padding(
                        padding: const EdgeInsets.only(top: 8.0),
                        child: Text(label.length > 5 ? '${label.substring(0, 4)}.' : label, style: const TextStyle(fontSize: 10)),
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
              barGroups: varianceData.asMap().entries.map((entry) {
                return BarChartGroupData(
                  x: entry.key,
                  barRods: [
                    BarChartRodData(toY: entry.value['est'], color: Colors.blue, width: 8, borderRadius: BorderRadius.circular(2)),
                    BarChartRodData(toY: entry.value['act'], color: Colors.purple, width: 8, borderRadius: BorderRadius.circular(2)),
                  ],
                );
              }).toList(),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            _legendItem('Estimated Time', Colors.blue),
            const SizedBox(width: 12),
            _legendItem('Actual Time', Colors.purple),
          ],
        ),
      ],
    ));
  }

  Widget _buildActivitySection(BuildContext context, ColorScheme colorScheme, bool isDark, List<dynamic> recentJobs, List<dynamic> upcomingJobs) {
    return Column(
      children: [
        if (upcomingJobs.isNotEmpty)
          _buildCardContainer(colorScheme, isDark, Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.event_available_rounded, color: Colors.orange),
                  const SizedBox(width: 8),
                  Text('Upcoming Scheduled Jobs', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.orange)),
                ],
              ),
              const SizedBox(height: 16),
              ...upcomingJobs.take(3).map((job) {
                final dateStr = job['scheduledStart']?.toString() ?? '';
                final parsed = DateTime.tryParse(dateStr);
                final formatted = parsed != null ? '${parsed.day}/${parsed.month} ${parsed.hour}:${parsed.minute.toString().padLeft(2, '0')}' : 'Pending';
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(job['jobType']?['name'] ?? 'Job', style: TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text(job['outlet']?['name'] ?? 'Unknown Outlet', style: TextStyle(fontSize: 12)),
                  trailing: Text(formatted, style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.primary)),
                );
              }),
            ],
          )),

        _buildCardContainer(colorScheme, isDark, Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Recent Events Feed', style: TextStyle(fontWeight: FontWeight.w600, color: colorScheme.onSurfaceVariant)),
            const SizedBox(height: 16),
            if (recentJobs.isEmpty) const Text('No recent activity.')
            else ...recentJobs.map((job) {
              final status = job['state']?.toString() ?? 'Created';
              final timeStr = job['updatedAt']?.toString() ?? job['createdAt']?.toString() ?? '';
              final parsed = DateTime.tryParse(timeStr);
              final timeFormatted = parsed != null ? '${parsed.hour}:${parsed.minute.toString().padLeft(2, '0')}' : '';
              
              Color statusColor = Colors.grey;
              if (status == 'Completed') statusColor = Colors.green;
              if (status == 'Cancelled') statusColor = Colors.red;
              if (status == 'InProgress' || status == 'OnSite') statusColor = Colors.blue;

              return Padding(
                padding: const EdgeInsets.only(bottom: 16.0),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      margin: const EdgeInsets.only(top: 4),
                      width: 10, height: 10,
                      decoration: BoxDecoration(color: statusColor, shape: BoxShape.circle),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${job['jobType']?['name'] ?? 'Job'} - $status', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                          const SizedBox(height: 2),
                          Text('${job['technician']?['name'] ?? 'Unassigned'} at ${job['outlet']?['name'] ?? 'Unknown'}', style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant)),
                        ],
                      ),
                    ),
                    Text(timeFormatted, style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant, fontWeight: FontWeight.bold)),
                  ],
                ),
              );
            }),
          ],
        )),
      ],
    );
  }

  Widget _legendItem(String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: const TextStyle(fontSize: 11)),
      ],
    );
  }

  Widget _statItem(String value, String label, Color color) {
    return Column(
      children: [
        Text(value, style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: color)),
        Text(label, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
      ],
    );
  }
}
