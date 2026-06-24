import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:technician_alignment/widgets/calendar_strip.dart';
import 'package:technician_alignment/widgets/job_card.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class ScheduleTab extends StatefulWidget {
  final List<dynamic> jobs;
  final bool isLoading;
  final DateTime selectedDate;
  final ValueChanged<DateTime> onDateSelected;

  const ScheduleTab({
    super.key,
    required this.jobs,
    required this.isLoading,
    required this.selectedDate,
    required this.onDateSelected,
  });

  @override
  State<ScheduleTab> createState() => _ScheduleTabState();
}

class _ScheduleTabState extends State<ScheduleTab> {
  String _searchQuery = '';

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    if (widget.isLoading) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SizedBox(height: 16),
          // Skeleton for calendar strip
          Container(
            height: 90,
            margin: const EdgeInsets.symmetric(horizontal: 16),
            decoration: BoxDecoration(
              color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
              borderRadius: BorderRadius.circular(16),
            ),
          ).animate(onPlay: (c) => c.repeat()).shimmer(duration: 1200.ms, color: colorScheme.surface),
          const SizedBox(height: 24),
          // Skeleton for jobs list
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: 4,
              itemBuilder: (context, index) => Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Container(
                  height: 100,
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                    borderRadius: BorderRadius.circular(16),
                  ),
                ).animate(onPlay: (c) => c.repeat()).shimmer(duration: 1200.ms, color: colorScheme.surface),
              ),
            ),
          ),
        ],
      );
    }

    // Filter jobs based on the selected date
    final dateFilteredJobs = widget.jobs.where((job) {
      if (job['scheduledStart'] == null) return false;
      final jobDate = DateTime.parse(job['scheduledStart']).toLocal();
      return jobDate.year == widget.selectedDate.year &&
          jobDate.month == widget.selectedDate.month &&
          jobDate.day == widget.selectedDate.day;
    }).toList();

    // Further filter by search query
    final filteredJobs = dateFilteredJobs.where((job) {
      if (_searchQuery.isEmpty) return true;
      final q = _searchQuery.toLowerCase();
      final title = (job['jobType']?['name'] ?? '').toString().toLowerCase();
      final outlet = (job['outlet']?['name'] ?? '').toString().toLowerCase();
      final id = (job['id'] ?? '').toString().toLowerCase();
      return title.contains(q) || outlet.contains(q) || id.contains(q);
    }).toList();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 16),
        // Date Header
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16.0),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              AiTranslatedText(
                DateFormat('MMMM yyyy', AppLocalizations.of(context)?.localeName).format(widget.selectedDate),
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: colorScheme.onSurface,
                    ),
              ),
              FilledButton.tonalIcon(
                onPressed: () => widget.onDateSelected(DateTime.now()),
                icon: const Icon(Icons.today_rounded, size: 18),
                label: Text(AppLocalizations.of(context)?.today ?? 'Today'),
                style: FilledButton.styleFrom(
                  visualDensity: VisualDensity.compact,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                ),
              ),
            ],
          ),
        ),
        // Calendar Strip
        CalendarStrip(
          selectedDate: widget.selectedDate,
          onDateSelected: widget.onDateSelected,
        ),
        // Search Bar
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16.0, vertical: 8.0),
          child: TextField(
            onChanged: (val) => setState(() => _searchQuery = val),
            decoration: InputDecoration(
              hintText: AppLocalizations.of(context)!.searchHint,
              prefixIcon: Icon(Icons.search, color: colorScheme.onSurfaceVariant),
              suffixIcon: _searchQuery.isNotEmpty 
                ? IconButton(icon: const Icon(Icons.clear), onPressed: () => setState(() => _searchQuery = ''))
                : null,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide.none,
              ),
              filled: true,
              fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
              contentPadding: const EdgeInsets.symmetric(vertical: 0),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: filteredJobs.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.event_busy_rounded,
                        size: 80,
                        color: colorScheme.onSurfaceVariant.withValues(alpha: 0.3),
                      ),
                      const SizedBox(height: 16),
                      Text(AppLocalizations.of(context)!.noJobsOnDate,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: colorScheme.onSurfaceVariant,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(AppLocalizations.of(context)?.enjoyFreeTime ?? 'Enjoy your free time!',
                        style: TextStyle(
                          color: colorScheme.onSurfaceVariant.withValues(alpha: 0.8),
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
                  itemCount: filteredJobs.length,
                  itemBuilder: (context, index) {
                    final job = filteredJobs[index];
                    final scheduledDate = DateFormat('MMM d, h:mm a', AppLocalizations.of(context)?.localeName).format(DateTime.parse(job['scheduledStart']).toLocal());
                    final outletName = job['outlet']?['name'] ?? AppLocalizations.of(context)!.unknownOutlet;

                    return JobCard(
                      title: job['jobType']?['name'] ?? AppLocalizations.of(context)!.generalJob,
                      subtitle: '$outletName • $scheduledDate',
                      status: Formatters.formatJobState(context, job['state']),
                      priority: job['priority'],
                      icon: Icons.settings_applications_rounded,
                      job: job,
                    ).animate().fadeIn(duration: 300.ms, delay: (index * 50).ms).slideY(begin: 0.1, duration: 300.ms);
                  },
                ),
        ),
      ],
    );
  }
}
