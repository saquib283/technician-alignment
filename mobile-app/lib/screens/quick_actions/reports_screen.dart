import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class ReportsScreen extends StatelessWidget {
  final Map<String, dynamic>? stats;

  const ReportsScreen({super.key, this.stats});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final overview = stats?['overview'] ?? {};
    final completedJobs = overview['completedJobs'] ?? 0;
    final double hoursWorked = double.tryParse(overview['totalHoursWorkedThisWeek']?.toString() ?? '0') ?? 0;
    final int completionRate = overview['completionRate'] ?? 0;
    final int totalJobsAssigned = overview['totalJobsAssigned'] ?? 0;

    return Scaffold(
      backgroundColor: isDark ? const Color(0xFF121212) : const Color(0xFFF5F7FA),
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.actionReports, style: const TextStyle(fontWeight: FontWeight.w600)),
        centerTitle: true,
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(AppLocalizations.of(context)!.performanceOverview,
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
            ).animate().fadeIn().slideX(begin: -0.1),
            const SizedBox(height: 8),
            Text(AppLocalizations.of(context)!.yourStatsForThisWeek,
              style: TextStyle(color: colorScheme.onSurfaceVariant),
            ).animate().fadeIn(delay: 100.ms).slideX(begin: -0.1),
            const SizedBox(height: 32),

            // Top Stats Row
            Row(
              children: [
                Expanded(child: _buildStatCard(context, 'Completed', completedJobs.toDouble(), Icons.check_circle_outline, Colors.green)),
                const SizedBox(width: 16),
                Expanded(child: _buildStatCard(context, 'Hours Logged', hoursWorked, Icons.timer_outlined, Colors.blue)),
              ],
            ).animate().fadeIn(delay: 200.ms).slideY(begin: 0.1),
            const SizedBox(height: 24),

            // Target Progress
            _buildTargetProgress(context, completedJobs, totalJobsAssigned, completionRate).animate().fadeIn(delay: 300.ms).slideY(begin: 0.1),
            const SizedBox(height: 32),

            // Weekly Chart Mock
            Text(AppLocalizations.of(context)!.jobsByDay,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ).animate().fadeIn(delay: 400.ms),
            const SizedBox(height: 16),
            _buildWeeklyChart(context).animate().fadeIn(delay: 500.ms).scale(alignment: Alignment.bottomCenter),
          ],
        ),
      ),
    );
  }

  Widget _buildStatCard(BuildContext context, String title, double value, IconData icon, Color color) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: isDark
            ? []
            : [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 10, offset: const Offset(0, 4))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: color),
          ),
          const SizedBox(height: 16),
          TweenAnimationBuilder<double>(
            tween: Tween<double>(begin: 0, end: value.toDouble()),
            duration: 1.seconds,
            curve: Curves.easeOutQuart,
            builder: (context, val, child) {
              return AiTranslatedText(
                title == 'Hours Logged' ? val.toStringAsFixed(1) : val.toInt().toString(),
                style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold),
              );
            },
          ),
          const SizedBox(height: 4),
          AiTranslatedText(title, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 13)),
        ],
      ),
    );
  }

  Widget _buildTargetProgress(BuildContext context, int completedJobs, int totalJobsAssigned, int completionRate) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: isDark
            ? []
            : [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 10, offset: const Offset(0, 4))],
      ),
      child: Row(
        children: [
          SizedBox(
            width: 80,
            height: 80,
            child: TweenAnimationBuilder<double>(
              tween: Tween<double>(begin: 0, end: completionRate / 100), // e.g. 85% complete
              duration: 1.5.seconds,
              curve: Curves.easeOutCubic,
              builder: (context, val, child) {
                return Stack(
                  fit: StackFit.expand,
                  children: [
                    CircularProgressIndicator(
                      value: val,
                      strokeWidth: 8,
                      backgroundColor: colorScheme.outlineVariant.withValues(alpha: 0.3),
                      valueColor: AlwaysStoppedAnimation(colorScheme.primary),
                    ),
                    Center(
                      child: AiTranslatedText(
                        '${(val * 100).toInt()}%',
                        style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                      ),
                    ),
                  ],
                );
              },
            ),
          ),
          const SizedBox(width: 24),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(AppLocalizations.of(context)!.weeklyTarget, style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                const SizedBox(height: 4),
                AiTranslatedText(
                  totalJobsAssigned == 0 ? 'No jobs assigned this week.' : (totalJobsAssigned - completedJobs > 0 ? 'You are almost there! ${totalJobsAssigned - completedJobs} more jobs to complete.' : 'Great job! All assigned jobs are completed.'),
                  style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildWeeklyChart(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    // Compute data from timesheet if available
    List<double> data = List.filled(7, 0.0);
    List<String> days = [];
    
    final timesheet = stats?['timesheet'] as List<dynamic>? ?? [];
    
    // Create an array for the last 7 days ending today
    final now = DateTime.now();
    for (int i = 6; i >= 0; i--) {
      final date = now.subtract(Duration(days: i));
      // Just use the first letter of weekday
      const weekdayNames = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
      days.add(weekdayNames[date.weekday - 1]);
    }
    
    // Sum hours worked per day
    for (var punch in timesheet) {
      if (punch['date'] != null && punch['durationHours'] != null) {
        try {
          final punchDate = DateTime.parse(punch['date']).toLocal();
          final duration = double.tryParse(punch['durationHours'].toString()) ?? 0.0;
          
          final diff = now.difference(punchDate).inDays;
          if (diff >= 0 && diff < 7) {
            // Index goes from 0 (6 days ago) to 6 (today)
            final index = 6 - diff;
            data[index] += duration;
          }
        } catch (_) {}
      }
    }
    
    double maxVal = data.fold(0.0, (prev, curr) => curr > prev ? curr : prev);
    if (maxVal == 0) maxVal = 8.0; // default scale if no data

    return Container(
      height: 200,
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: isDark
            ? []
            : [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 10, offset: const Offset(0, 4))],
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: List.generate(7, (index) {
          final heightFactor = data[index] / maxVal;
          return Column(
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: heightFactor),
                duration: (800 + index * 100).ms,
                curve: Curves.elasticOut,
                builder: (context, val, child) {
                  return Container(
                    width: 24,
                    height: val * 120, // Max height 120
                    decoration: BoxDecoration(
                      color: index == 5 ? colorScheme.primary : colorScheme.primary.withValues(alpha: 0.3),
                      borderRadius: BorderRadius.circular(12),
                    ),
                  );
                },
              ),
              const SizedBox(height: 12),
              AiTranslatedText(
                days[index],
                style: TextStyle(
                  color: colorScheme.onSurfaceVariant,
                  fontWeight: index == 5 ? FontWeight.bold : FontWeight.normal,
                ),
              ),
            ],
          );
        }),
      ),
    );
  }
}
