import 'package:flutter/material.dart';
import 'package:technician_alignment/utils/theme_constants.dart';
import 'package:technician_alignment/screens/job_details_screen.dart';
import 'package:technician_alignment/screens/punch_screen.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/utils/formatters.dart';

class DashboardTab extends StatefulWidget {
  final List<dynamic> jobs;
  final Map<String, dynamic>? stats;
  final bool isLoading;
  final String? error;
  final VoidCallback onSeeAll;
  final RefreshCallback? onRefresh;
  final String? userRole;

  const DashboardTab({
    super.key,
    required this.jobs,
    this.stats,
    required this.isLoading,
    this.error,
    required this.onSeeAll,
    this.onRefresh,
    this.userRole,
  });

  @override
  State<DashboardTab> createState() => _DashboardTabState();
}

class _DashboardTabState extends State<DashboardTab> {
  void _showJobDetailsModal(BuildContext context, dynamic job) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (context) {
        final colorScheme = Theme.of(context).colorScheme;
        return Container(
          height: MediaQuery.of(context).size.height * 0.75,
          decoration: BoxDecoration(
            color: colorScheme.surface,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
          ),
          child: Column(
            children: [
              Container(
                margin: const EdgeInsets.symmetric(vertical: 12),
                height: 4,
                width: 40,
                decoration: BoxDecoration(
                  color: colorScheme.onSurfaceVariant.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(AppLocalizations.of(context)!.jobInformation,
                      style: AppTheme.headingLarge,
                    ),
                    IconButton(
                      icon: const Icon(Icons.close),
                      onPressed: () => Navigator.pop(context),
                    )
                  ],
                ),
              ),
              const Divider(),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildDetailRow(Icons.confirmation_number_outlined, 'Job ID', job['id']?.toString() ?? 'N/A'),
                      _buildDetailRow(Icons.build_circle_outlined, 'Job Type', job['jobType']?['name'] ?? 'General Job', translateValue: true),
                      _buildDetailRow(Icons.business_outlined, 'Outlet', job['outlet']?['name'] ?? 'N/A', translateValue: true),
                      _buildDetailRow(Icons.label_important_outline, 'State', job['state'] ?? 'N/A'),
                      _buildDetailRow(Icons.priority_high_outlined, 'Priority', job['priority'] ?? 'N/A'),
                      if (job['scheduledStart'] != null)
                        _buildDetailRow(Icons.calendar_today_outlined, 'Scheduled Start', DateTime.parse(job['scheduledStart']).toLocal().toString().split('.')[0]),
                      _buildDetailRow(Icons.description_outlined, 'Description', job['description'] ?? 'No description', translateValue: true),
                      const SizedBox(height: 32),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton.icon(
                          onPressed: () {
                             Navigator.pop(context);
                             Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (context) => JobDetailsScreen(job: job),
                              ),
                            );
                          },
                          icon: const Icon(Icons.arrow_forward),
                          label: Text(AppLocalizations.of(context)!.goToActionPage),
                          style: FilledButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(
                              borderRadius: AppRadii.defaultRadius,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDetailRow(IconData icon, String label, String value, {bool translateValue = false}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 20),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppTheme.primaryAction.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, size: 24, color: AppTheme.primaryAction),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AiTranslatedText(label, style: AppTheme.bodySmall.copyWith(color: AppTheme.textSecondary, fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                translateValue ? AiTranslatedText(value, style: AppTheme.bodyLarge) : AiTranslatedText(value, style: AppTheme.bodyLarge),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusBadge(String? state) {
    Color bgColor = Colors.grey.shade100;
    Color textColor = Colors.grey.shade700;
    
    switch (state) {
      case 'Created':
        bgColor = Colors.blueGrey.shade50;
        textColor = Colors.blueGrey.shade700;
        break;
      case 'Assigned':
      case 'EnRoute':
      case 'OnSite':
        bgColor = Colors.blue.shade50;
        textColor = Colors.blue.shade700;
        break;
      case 'InProgress':
        bgColor = Colors.amber.shade50;
        textColor = Colors.amber.shade800;
        break;
      case 'Completed':
      case 'Resolved':
        bgColor = Colors.green.shade50;
        textColor = Colors.green.shade700;
        break;
    }
    
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: textColor.withValues(alpha: 0.2)),
      ),
      child: AiTranslatedText(
        Formatters.formatJobState(context, state),
        style: TextStyle(
          color: textColor,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final List<dynamic> sortedJobs = List.from(widget.jobs);
    sortedJobs.sort((a, b) {
      final activeStates = ['InProgress', 'OnSite', 'EnRoute', 'Accepted', 'Assigned'];
      final stateScoreA = activeStates.indexOf(a['state'] ?? '');
      final stateScoreB = activeStates.indexOf(b['state'] ?? '');
      
      final bool isOverdueA = a['scheduledEnd'] != null && DateTime.tryParse(a['scheduledEnd'].toString())?.toLocal().isBefore(DateTime.now()) == true && stateScoreA != -1;
      final bool isOverdueB = b['scheduledEnd'] != null && DateTime.tryParse(b['scheduledEnd'].toString())?.toLocal().isBefore(DateTime.now()) == true && stateScoreB != -1;
      
      if (isOverdueA && !isOverdueB) return -1;
      if (!isOverdueA && isOverdueB) return 1;

      if (stateScoreA != -1 && stateScoreB != -1) return stateScoreA.compareTo(stateScoreB);
      if (stateScoreA != -1) return -1;
      if (stateScoreB != -1) return 1;
      
      return 0;
    });

    dynamic nextUpJob;
    List<dynamic> upcomingJobs = [];
    
    final pendingJobs = sortedJobs.where((j) => !['Completed', 'Resolved'].contains(j['state'])).toList();

    if (pendingJobs.isNotEmpty) {
      final activeStates = ['InProgress', 'OnSite', 'EnRoute', 'Accepted', 'Assigned'];
      if (activeStates.contains(pendingJobs.first['state'])) {
        nextUpJob = pendingJobs.first;
        upcomingJobs = pendingJobs.sublist(1);
      } else {
        upcomingJobs = pendingJobs;
      }
    }

    return RefreshIndicator(
      onRefresh: widget.onRefresh ?? () async {},
      child: widget.isLoading && widget.jobs.isEmpty
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.only(bottom: 100),
            children: [
              // --- OVERVIEW SECTION ---
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
                child: Row(
                  children: [
                    Icon(Icons.dashboard_rounded, color: Colors.blueGrey.shade700, size: 22),
                    const SizedBox(width: 8),
                    Text(AppLocalizations.of(context)?.todaysOverview ?? 'Today\'s Overview',
                      style: TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: Theme.of(context).colorScheme.onSurface,
                        letterSpacing: -0.5,
                      ),
                    ),
                  ],
                ),
              ),

              if (widget.stats != null)
                _buildShiftOverviewCard(widget.stats!),
                
              if (widget.error != null)
                Container(
                  padding: const EdgeInsets.all(16),
                  margin: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: AppTheme.alertAction.withValues(alpha: 0.1),
                    borderRadius: AppRadii.defaultRadius,
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline, color: AppTheme.alertAction, size: 32),
                      const SizedBox(width: 16),
                      Expanded(
                        child: AiTranslatedText(
                          widget.error!,
                          style: AppTheme.bodyLarge.copyWith(color: AppTheme.alertAction),
                        ),
                      ),
                    ],
                  ),
                ),
              
              if (sortedJobs.isEmpty && !widget.isLoading && widget.error == null)
                Container(
                  margin: const EdgeInsets.all(16),
                  padding: const EdgeInsets.all(32),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceMuted,
                    borderRadius: AppRadii.largeRadius,
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.check_circle_outline, size: 64, color: AppTheme.successAction),
                      const SizedBox(height: 16),
                      Text(AppLocalizations.of(context)?.allDone ?? 'All done!',
                        style: AppTheme.headingMedium,
                      ),
                      const SizedBox(height: 8),
                      Text(AppLocalizations.of(context)?.noAssignedTasks ?? 'You have no assigned tasks.',
                        textAlign: TextAlign.center,
                        style: AppTheme.bodyLarge,
                      ),
                    ],
                  ),
                ),
                
              if (sortedJobs.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  child: Row(
                    children: [
                      Expanded(
                        child: _buildStatCard(AppLocalizations.of(context)?.statActive ?? 'Active', sortedJobs.where((j) => ['Assigned', 'EnRoute', 'OnSite', 'InProgress'].contains(j['state'])).length.toString(), Icons.play_circle_fill, Colors.blue),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildStatCard(AppLocalizations.of(context)?.statPriority ?? 'Priority', sortedJobs.where((j) => j['priority'] == 'High' || j['priority'] == 'Urgent').length.toString(), Icons.warning_rounded, Colors.red),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: _buildStatCard(AppLocalizations.of(context)?.statDone ?? 'Done', sortedJobs.where((j) => ['Completed', 'Resolved'].contains(j['state'])).length.toString(), Icons.check_circle_rounded, Colors.green),
                      ),
                    ],
                  ),
                ),
                Builder(
                  builder: (context) {
                    final total = sortedJobs.length;
                    final completed = sortedJobs.where((j) => ['Completed', 'Resolved'].contains(j['state'])).length;
                    final double progress = total > 0 ? completed / total : 0.0;
                    final isDark = Theme.of(context).brightness == Brightness.dark;
                    return Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16.0),
                      child: Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          color: isDark ? Theme.of(context).colorScheme.surfaceContainerHighest : Colors.white,
                          borderRadius: BorderRadius.circular(24),
                          boxShadow: [
                            BoxShadow(color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.03), blurRadius: 10, offset: const Offset(0, 4)),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                Text(AppLocalizations.of(context)?.dailyProgress ?? 'Daily Progress', style: TextStyle(color: Theme.of(context).colorScheme.onSurface, fontSize: 16, fontWeight: FontWeight.w800)),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: isDark ? Colors.green.withValues(alpha: 0.15) : Colors.green.shade50,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: AiTranslatedText('$completed / $total ${AppLocalizations.of(context)?.jobsText ?? 'Jobs'}', style: TextStyle(color: isDark ? Colors.green.shade400 : Colors.green.shade700, fontSize: 13, fontWeight: FontWeight.bold)),
                                ),
                              ],
                            ),
                            const SizedBox(height: 16),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(8),
                              child: LinearProgressIndicator(
                                value: progress,
                                backgroundColor: isDark ? Theme.of(context).colorScheme.surfaceContainer : Colors.grey.shade100,
                                valueColor: AlwaysStoppedAnimation<Color>(Colors.green.shade500),
                                minHeight: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }
                ),

                const SizedBox(height: 32),
                
                // --- SEPARATOR ---
                Container(
                  height: 8,
                  width: double.infinity,
                  color: Colors.grey.shade200,
                ),

                // --- AGENDA SECTION ---
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
                  child: Row(
                    children: [
                      Icon(Icons.view_agenda_rounded, color: Colors.blueGrey.shade700, size: 22),
                      const SizedBox(width: 8),
                      Text(AppLocalizations.of(context)?.myAgenda ?? 'My Agenda',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          color: Theme.of(context).colorScheme.onSurface,
                          letterSpacing: -0.5,
                        ),
                      ),
                    ],
                  ),
                ),

                if (nextUpJob != null) ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 8.0),
                    child: Row(
                      children: [
                        Icon(Icons.bolt, color: Colors.amber.shade600, size: 18),
                        const SizedBox(width: 6),
                        Text(AppLocalizations.of(context)?.nextUp ?? 'NEXT UP', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Theme.of(context).brightness == Brightness.dark ? Colors.white54 : Colors.black54, letterSpacing: 0.5)),
                      ],
                    ),
                  ),
                  _buildAdvancedJobCard(context, nextUpJob, isNextUp: true),
                  const SizedBox(height: 16),
                ],
                if (upcomingJobs.isNotEmpty) ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 8.0),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(AppLocalizations.of(context)?.upcomingTasks ?? 'Upcoming Tasks',
                          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Theme.of(context).colorScheme.onSurface),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                          decoration: BoxDecoration(
                            color: AppTheme.primaryAction.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: AiTranslatedText(
                            '${upcomingJobs.length}',
                            style: AppTheme.bodyMedium.copyWith(color: AppTheme.primaryAction, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
                  ),
                  ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: upcomingJobs.length,
                    itemBuilder: (context, index) {
                      return _buildAdvancedJobCard(context, upcomingJobs[index]);
                    },
                  ),
                ],
              ],
            ],
          ),
    );
  }

  Widget _buildAdvancedJobCard(BuildContext context, dynamic job, {bool isNextUp = false}) {
    final state = job['state'] ?? 'Unknown';
    final jobType = job['jobType']?['name'] ?? 'General Task';
    final outletName = job['outlet']?['name'] ?? 'Unknown Location';
    final priority = job['priority'] ?? 'Medium';
    final scheduledStart = job['scheduledStart'];
    final shortId = job['id']?.toString().substring(0, 8) ?? 'Unknown';
    
    // Compute placeholder metadata
    final taskCount = job['tasks']?.length ?? 1;
    final String etaText = AppLocalizations.of(context)?.estTime ?? 'Est. 1.5 hrs';
    final String distanceText = '3.2 km away';

    final scheduledEnd = job['scheduledEnd'];
    DateTime? startDate;
    if (scheduledStart != null) {
      startDate = DateTime.parse(scheduledStart).toLocal();
    }
    DateTime? endDate;
    if (scheduledEnd != null) {
      endDate = DateTime.parse(scheduledEnd).toLocal();
    }
    
    final bool isOverdue = endDate != null && endDate.isBefore(DateTime.now()) && ['InProgress', 'OnSite', 'EnRoute', 'Accepted', 'Assigned'].contains(state);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: isNextUp ? Colors.blue.withValues(alpha: 0.3) : (isDark ? Colors.grey.withValues(alpha: 0.1) : Colors.grey.shade100), width: isNextUp ? 2 : 1),
        boxShadow: [
          BoxShadow(
            color: (isNextUp ? Colors.blue.shade100 : Colors.black).withValues(alpha: isDark ? 0.3 : (isNextUp ? 0.3 : 0.04)),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => JobDetailsScreen(job: job)),
            );
          },
          borderRadius: BorderRadius.circular(24),
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: Colors.blue.shade50,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Icon(Icons.handyman_rounded, color: Colors.blue.shade700, size: 24),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          AiTranslatedText(
                            jobType,
                            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: isDark ? Colors.white : Colors.black87),
                          ),
                          const SizedBox(height: 4),
                          AiTranslatedText(
                            'ID: #$shortId',
                            style: TextStyle(color: isDark ? Colors.grey.shade400 : Colors.grey.shade500, fontSize: 13, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
                    ),
                    _buildStatusBadge(state),
                  ],
                ),
                const SizedBox(height: 20),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: isDark ? Theme.of(context).colorScheme.surfaceContainer : Colors.grey.shade50,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: isDark ? Colors.transparent : Colors.grey.shade200),
                  ),
                  child: Column(
                    children: [
                      _buildInfoRow(Icons.location_on_rounded, outletName, translateText: true),
                      if (startDate != null) ...[
                        const SizedBox(height: 10),
                        _buildInfoRow(Icons.schedule_rounded, '${startDate.month}/${startDate.day}/${startDate.year} • ${startDate.hour.toString().padLeft(2, '0')}:${startDate.minute.toString().padLeft(2, '0')}${endDate != null ? ' - ${endDate.hour.toString().padLeft(2, '0')}:${endDate.minute.toString().padLeft(2, '0')}' : ''}'),
                      ],
                      const SizedBox(height: 10),
                      _buildInfoRow(Icons.assignment_rounded, '$taskCount ${AppLocalizations.of(context)?.tasksText ?? 'tasks'} • $etaText'),
                    ],
                  ),
                ),
                if (priority == 'High' || priority == 'Urgent' || isOverdue) ...[
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      const Icon(Icons.error_outline_rounded, color: Colors.redAccent, size: 16),
                      const SizedBox(width: 6),
                      AiTranslatedText(isOverdue ? (AppLocalizations.of(context)?.overdue ?? 'OVERDUE') : '${AppLocalizations.of(context)?.statPriority ?? 'Priority'}: $priority', style: const TextStyle(color: Colors.redAccent, fontSize: 13, fontWeight: FontWeight.w900, letterSpacing: 0.5)),
                      if (isOverdue && (priority == 'High' || priority == 'Urgent')) ...[
                        const SizedBox(width: 10),
                        AiTranslatedText('• ${AppLocalizations.of(context)?.statPriority ?? 'Priority'}: $priority', style: const TextStyle(color: Colors.redAccent, fontSize: 13, fontWeight: FontWeight.w700)),
                      ],
                    ],
                  ),
                ],
                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(AppLocalizations.of(context)?.viewFullDetails ?? 'View full details',
                      style: TextStyle(color: Colors.blue.shade700, fontWeight: FontWeight.w700, fontSize: 14),
                    ),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: Colors.blue.shade50,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(Icons.arrow_forward_ios_rounded, size: 14, color: Colors.blue.shade700),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSmartActionButton(String state) {
    String buttonText = 'View Job';
    IconData buttonIcon = Icons.arrow_forward;
    Color bgColor = AppTheme.primaryAction;
    Color textColor = Colors.white;

    switch (state) {
      case 'Assigned':
      case 'Accepted':
        buttonText = 'Start Travel';
        buttonIcon = Icons.navigation;
        break;
      case 'EnRoute':
        buttonText = 'Mark Arrived';
        buttonIcon = Icons.location_on;
        bgColor = Colors.amber.shade600;
        break;
      case 'OnSite':
        buttonText = 'Begin Work';
        buttonIcon = Icons.play_arrow;
        bgColor = Colors.green.shade600;
        break;
    }

    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        color: bgColor,
        borderRadius: BorderRadius.circular(12),
      ),
      alignment: Alignment.center,
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(buttonIcon, size: 18, color: textColor),
          const SizedBox(width: 8),
          AiTranslatedText(
            buttonText,
            style: TextStyle(color: textColor, fontWeight: FontWeight.bold, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildInfoRow(IconData icon, String text, {Color? color, bool translateText = false}) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final defaultColor = isDark ? Colors.grey.shade300 : Colors.grey.shade700;
    return Row(
      children: [
        Icon(icon, size: 18, color: color ?? (isDark ? Colors.grey.shade400 : Colors.grey.shade400)),
        const SizedBox(width: 10),
        Expanded(
          child: translateText
              ? AiTranslatedText(
                  text,
                  style: TextStyle(color: color ?? defaultColor, fontSize: 14, fontWeight: FontWeight.w500),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                )
              : AiTranslatedText(
                  text,
                  style: TextStyle(color: color ?? defaultColor, fontSize: 14, fontWeight: FontWeight.w500),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
        ),
      ],
    );
  }

  Widget _buildStatCard(String title, String count, IconData icon, MaterialColor color) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 12),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(20),
        boxShadow: [
          BoxShadow(
            color: color.withValues(alpha: isDark ? 0.1 : 0.5),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: isDark ? color.withValues(alpha: 0.15) : color.shade50,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: isDark ? color.shade300 : color.shade600, size: 24),
          ),
          const SizedBox(height: 12),
          AiTranslatedText(count, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: isDark ? Colors.white : color.shade900)),
          const SizedBox(height: 4),
          AiTranslatedText(title, style: TextStyle(fontSize: 13, color: isDark ? Colors.white70 : color.shade700, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  Widget _buildShiftOverviewCard(Map<String, dynamic> stats) {
    final shift = stats['shift'] ?? {};
    final bool isPunchedIn = shift['isPunchedIn'] == true;
    final int shiftMins = shift['currentShiftTimeMins'] ?? 0;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return GestureDetector(
      onTap: () async {
        await Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const PunchScreen()),
        );
        // Refresh dashboard after returning from PunchScreen
        if (widget.onRefresh != null) widget.onRefresh!();
      },
      child: Container(
        margin: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: isPunchedIn ? (isDark ? Colors.green.withValues(alpha: 0.1) : Colors.green.shade50) : (isDark ? Colors.blueGrey.withValues(alpha: 0.15) : Colors.blueGrey.shade50),
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: isPunchedIn ? (isDark ? Colors.green.withValues(alpha: 0.3) : Colors.green.shade200) : (isDark ? Colors.blueGrey.withValues(alpha: 0.3) : Colors.blueGrey.shade200),
            width: 1.5,
          ),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: isPunchedIn ? (isDark ? Colors.green.withValues(alpha: 0.2) : Colors.green.shade100) : (isDark ? Colors.blueGrey.withValues(alpha: 0.2) : Colors.blueGrey.shade100),
                shape: BoxShape.circle,
              ),
              child: Icon(
                isPunchedIn ? Icons.timer_outlined : Icons.timer_off_outlined,
                color: isPunchedIn ? (isDark ? Colors.green.shade300 : Colors.green.shade800) : (isDark ? Colors.blueGrey.shade300 : Colors.blueGrey.shade800),
                size: 28,
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AiTranslatedText(
                    isPunchedIn ? (AppLocalizations.of(context)?.onShift ?? 'On Shift') : (AppLocalizations.of(context)?.offDuty ?? 'Off Duty'),
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                      color: isPunchedIn ? (isDark ? Colors.green.shade300 : Colors.green.shade900) : (isDark ? Colors.blueGrey.shade300 : Colors.blueGrey.shade900),
                    ),
                  ),
                  const SizedBox(height: 4),
                  AiTranslatedText(
                    isPunchedIn 
                        ? '${AppLocalizations.of(context)?.shiftDuration ?? 'Duration:'} ${shiftMins ~/ 60}h ${shiftMins % 60}m'
                        : (AppLocalizations.of(context)?.punchInPrompt ?? 'Tap here to punch in and start your day.'),
                    style: TextStyle(
                      fontSize: 14,
                      color: isPunchedIn ? (isDark ? Colors.green.shade400 : Colors.green.shade700) : (isDark ? Colors.blueGrey.shade400 : Colors.blueGrey.shade700),
                    ),
                  ),
                ],
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              color: isPunchedIn ? Colors.green.shade400 : Colors.blueGrey.shade400,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTechnicianIdentityHeader(Map<String, dynamic> stats) {
    final user = stats['user'] ?? {};
    final shift = stats['shift'] ?? {};
    
    final bool isPunchedIn = shift['isPunchedIn'] == true;
    final int shiftMins = shift['currentShiftTimeMins'] ?? 0;
    final String shiftText = isPunchedIn 
        ? 'Online • ${shiftMins ~/ 60}h ${shiftMins % 60}m'
        : 'Offline';

    final rating = (user['ratingAvg'] ?? 0.0).toDouble();
    
    String rawUrl = user['profilePhotoUrl'] ?? '';
    if (rawUrl.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      rawUrl = host + rawUrl;
    }
    final photoUrl = rawUrl.isNotEmpty ? rawUrl : null;

    final skills = (user['skills'] as List<dynamic>?) ?? [];
    final colorScheme = Theme.of(context).colorScheme;

    return Container(
      margin: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF111827), Color(0xFF1F2937)], // Premium dark slate gradient
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF111827).withValues(alpha: 0.25),
            blurRadius: 20,
            offset: const Offset(0, 10),
          ),
        ],
        border: Border.all(
          color: Colors.white.withValues(alpha: 0.1),
          width: 1,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Container(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: colorScheme.primary.withValues(alpha: 0.6), width: 3),
                  boxShadow: [
                    BoxShadow(
                      color: colorScheme.primary.withValues(alpha: 0.3),
                      blurRadius: 15,
                      spreadRadius: 2,
                    ),
                  ],
                ),
                child: CircleAvatar(
                  radius: 36,
                  backgroundColor: const Color(0xFF374151),
                  backgroundImage: photoUrl != null ? NetworkImage(photoUrl) : null,
                  child: photoUrl == null 
                      ? const Icon(Icons.person_rounded, size: 36, color: Colors.white70)
                      : null,
                ),
              ),
              const SizedBox(width: 20),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AiTranslatedText(
                      user['name'] ?? 'Technician',
                      style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        letterSpacing: -0.5,
                        color: Colors.white,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: isPunchedIn ? Colors.greenAccent.withValues(alpha: 0.2) : Colors.redAccent.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(
                                color: isPunchedIn ? Colors.greenAccent.withValues(alpha: 0.5) : Colors.redAccent.withValues(alpha: 0.5),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  isPunchedIn ? Icons.wifi_tethering_rounded : Icons.portable_wifi_off_rounded,
                                  size: 14,
                                  color: isPunchedIn ? Colors.greenAccent : Colors.redAccent,
                                ),
                                const SizedBox(width: 6),
                                AiTranslatedText(
                                  shiftText,
                                  style: TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                    color: isPunchedIn ? Colors.greenAccent : Colors.redAccent,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 12),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: Colors.amber.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: Colors.amber.withValues(alpha: 0.4)),
                            ),
                            child: Row(
                              children: [
                                const Icon(Icons.star_rounded, color: Colors.amber, size: 14),
                                const SizedBox(width: 4),
                                AiTranslatedText(
                                  rating > 0 ? rating.toStringAsFixed(1) : 'New',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: Colors.amber,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          if (skills.isNotEmpty) ...[
            const SizedBox(height: 20),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: skills.take(3).map((s) => Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.05),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
                ),
                child: AiTranslatedText(
                  s.toString().toUpperCase(),
                  style: const TextStyle(
                    fontSize: 10,
                    letterSpacing: 0.5,
                    color: Colors.white70,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              )).toList(),
            ),
          ],
        ],
      ),
    );
  }
}
