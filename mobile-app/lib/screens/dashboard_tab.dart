import 'package:flutter/material.dart';
import 'package:technician_alignment/utils/theme_constants.dart';
import 'package:technician_alignment/screens/job_details_screen.dart';
import 'package:technician_alignment/screens/punch_screen.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/screens/quick_actions/reports_screen.dart';
import 'package:technician_alignment/screens/add_expense_screen.dart';

class DashboardTab extends StatefulWidget {
  final List<dynamic> jobs;
  final Map<String, dynamic>? stats;
  final bool isLoading;
  final String? error;
  final VoidCallback onSeeAll;
  final VoidCallback? onNavigateToSchedule;
  final RefreshCallback? onRefresh;
  final String? userRole;

  const DashboardTab({
    super.key,
    required this.jobs,
    this.stats,
    required this.isLoading,
    this.error,
    required this.onSeeAll,
    this.onNavigateToSchedule,
    this.onRefresh,
    this.userRole,
  });

  @override
  State<DashboardTab> createState() => _DashboardTabState();
}

class _DashboardTabState extends State<DashboardTab> {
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

    final activeStates = ['InProgress', 'OnSite', 'EnRoute', 'Accepted'];
    final completedStates = ['Completed', 'Resolved'];
    
    final activeJobs = sortedJobs.where((j) => activeStates.contains(j['state'])).toList();
    final newJobs = sortedJobs.where((j) => !activeStates.contains(j['state']) && !completedStates.contains(j['state'])).toList();

    return RefreshIndicator(
      onRefresh: widget.onRefresh ?? () async {},
      child: widget.isLoading && widget.jobs.isEmpty
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.only(bottom: 100),
            children: [
              _buildProfileHeader(context),
              
              if (widget.error != null)
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 0),
                  child: Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: AppTheme.alertAction.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.error_outline, color: AppTheme.alertAction),
                        const SizedBox(width: 12),
                        Expanded(
                          child: AiTranslatedText(
                            widget.error!,
                            style: AppTheme.bodyLarge.copyWith(color: AppTheme.alertAction),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              
              if (sortedJobs.isEmpty && !widget.isLoading && widget.error == null)
                Container(
                  margin: const EdgeInsets.fromLTRB(20, 24, 20, 20),
                  padding: const EdgeInsets.all(40),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceMuted,
                    borderRadius: BorderRadius.circular(16),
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
                
              _buildUrgentBanner(context),
              
              _buildSectionTitle(context, AppLocalizations.of(context)!.quickActions, count: 0),
              _buildQuickActions(context),
              const SizedBox(height: 24),

              _buildTodayAtAGlance(context),
              
              if (newJobs.isNotEmpty) ...[
                _buildSectionTitle(context, AppLocalizations.of(context)!.newJobs, count: newJobs.length, onSeeAll: widget.onSeeAll),
                ...newJobs.take(3).map((job) => _buildConsistentJobCard(context, job)),
              ],

              if (activeJobs.isNotEmpty) ...[
                _buildSectionTitle(context, AppLocalizations.of(context)!.activeJobsTitle, count: activeJobs.length, onSeeAll: widget.onSeeAll),
                ...activeJobs.take(3).map((job) => _buildConsistentJobCard(context, job, isActive: true)),
              ],
            ],
          ),
    );
  }

  Widget _buildProfileHeader(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    final timesheet = widget.stats?['timesheet'] as List<dynamic>? ?? [];
    bool isPunchedIn = timesheet.isNotEmpty && timesheet.first['status'] == 'Active';

    // Parse the start time to show "Since 08:15 AM"
    String sinceTime = '';
    if (isPunchedIn && timesheet.first['startTime'] != null) {
      final startTime = DateTime.tryParse(timesheet.first['startTime'].toString())?.toLocal();
      if (startTime != null) {
        String formattedTime = '${startTime.hour.toString().padLeft(2, '0')}:${startTime.minute.toString().padLeft(2, '0')} ${startTime.hour >= 12 ? 'PM' : 'AM'}';
        sinceTime = AppLocalizations.of(context)!.sinceTime(formattedTime);
      }
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          // Duty Status
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 10,
                    height: 10,
                    decoration: BoxDecoration(
                      color: isPunchedIn ? Colors.green.shade500 : Colors.grey.shade400,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    isPunchedIn ? AppLocalizations.of(context)!.onDuty : AppLocalizations.of(context)!.offDuty,
                    style: TextStyle(
                      color: isDark ? Colors.white : Colors.black87,
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.5,
                    ),
                  ),
                ],
              ),
              if (sinceTime.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text(
                  sinceTime,
                  style: TextStyle(
                    color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }



  Widget _buildUrgentBanner(BuildContext context) {
    final overview = widget.stats?['overview'] ?? {};
    final overdueJobs = overview['overdueJobs'] ?? 0;
    
    if (overdueJobs == 0) return const SizedBox.shrink();
    
    return Container(
      margin: const EdgeInsets.fromLTRB(20, 8, 20, 24),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      decoration: BoxDecoration(
        color: const Color(0xFFFEF2F2), // Light red
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: const BoxDecoration(
              color: Colors.white,
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.warning_rounded, color: Colors.red.shade600, size: 20),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '$overdueJobs ${overdueJobs > 1 ? AppLocalizations.of(context)!.overdueJobsPlural : AppLocalizations.of(context)!.overdueJobSingle}',
                  style: TextStyle(
                    color: Colors.red.shade700,
                    fontWeight: FontWeight.w800,
                    fontSize: 13,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 2),
                Text(AppLocalizations.of(context)!.slaBreachRiskImmediateAttentionRequired,
                  style: TextStyle(
                    color: Colors.grey.shade700,
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          Icon(Icons.chevron_right, color: Colors.grey.shade600),
        ],
      ),
    );
  }

  Widget _buildTodayAtAGlance(BuildContext context) {
    final overview = widget.stats?['overview'] ?? {};
    final completedJobs = overview['completedJobs'] ?? 0;
    final overdueJobs = overview['overdueJobs'] ?? 0;
    
    // We compute assigned and active from the jobs list directly for live accuracy
    final activeStates = ['InProgress', 'OnSite', 'EnRoute', 'Accepted'];
    final completedStates = ['Completed', 'Resolved'];
    
    final activeCount = widget.jobs.where((j) => activeStates.contains(j['state'])).length;
    final assignedCount = widget.jobs.where((j) => !activeStates.contains(j['state']) && !completedStates.contains(j['state'])).length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
          child: Text(AppLocalizations.of(context)!.todayAtAGlance,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: Theme.of(context).brightness == Brightness.dark ? Colors.grey.shade400 : Colors.grey.shade600,
              letterSpacing: 0.5,
            ),
          ),
        ),
        SizedBox(
          height: 135,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 16),
            children: [
              _buildGlanceCard(context, AppLocalizations.of(context)!.assignedJobs.replaceFirst(' ', '\n'), assignedCount.toString(), Icons.work_rounded, Colors.blue),
              _buildGlanceCard(context, AppLocalizations.of(context)!.activeJobs.replaceFirst(' ', '\n'), activeCount.toString(), Icons.play_circle_fill_rounded, Colors.orange),
              _buildGlanceCard(context, AppLocalizations.of(context)!.completedJobs.replaceFirst(' ', '\n'), completedJobs.toString(), Icons.check_circle_rounded, Colors.green),
              _buildGlanceCard(context, AppLocalizations.of(context)!.overdueJobs.replaceFirst(' ', '\n'), overdueJobs.toString(), Icons.error_rounded, Colors.red),
            ],
          ),
        ),
        const SizedBox(height: 24),
      ],
    );
  }

  Widget _buildGlanceCard(BuildContext context, String title, String value, IconData icon, MaterialColor color) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Container(
      width: 110,
      margin: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surface : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.04),
            blurRadius: 10,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: color.shade50,
              shape: BoxShape.circle,
            ),
            child: Icon(icon, color: color.shade500, size: 18),
          ),
          const Spacer(),
          Text(
            value,
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w800,
              color: isDark ? Colors.white : Colors.black87,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            title,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w500,
              color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
              height: 1.1,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSectionTitle(BuildContext context, String title, {int count = 0, VoidCallback? onSeeAll}) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            title,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w700,
              color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
              letterSpacing: 0.5,
            ),
          ),
          if (onSeeAll != null && count > 0)
            InkWell(
              onTap: onSeeAll,
              child: Text(
                '${AppLocalizations.of(context)!.viewAll} ($count)',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                  color: Colors.blue.shade600,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildConsistentJobCard(BuildContext context, dynamic job, {bool isActive = false}) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final jobType = job['jobType']?['name']?.toString() ?? 'General Task';
    final outletName = job['outlet']?['name']?.toString() ?? 'Unknown Location';
    final state = job['state']?.toString();
    final jobId = job['id']?.toString().substring(job['id'].toString().length - 4) ?? '0000'; // Mock short ID
    
    final scheduledStart = job['scheduledStart'];
    final scheduledEnd = job['scheduledEnd'];
    
    DateTime? startDate;
    if (scheduledStart != null) {
      startDate = DateTime.tryParse(scheduledStart.toString())?.toLocal();
    }
    
    final bool isOverdue = scheduledEnd != null && DateTime.tryParse(scheduledEnd.toString())?.toLocal().isBefore(DateTime.now()) == true && ['InProgress', 'OnSite', 'EnRoute', 'Accepted', 'Assigned'].contains(state);
    
    Color edgeColor = Colors.blue.shade600; // Default New
    Color iconBgColor = Colors.blue.shade50;
    Color iconColor = Colors.blue.shade600;
    
    if (isActive) {
      edgeColor = Colors.orange.shade500;
      iconBgColor = Colors.orange.shade50;
      iconColor = Colors.orange.shade600;
    }

    return Container(
      margin: const EdgeInsets.only(left: 20, right: 20, bottom: 16),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surface : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.04),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Left Color Edge
              Container(
                width: 6,
                color: edgeColor,
              ),
              // Card Content
              Expanded(
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => JobDetailsScreen(job: job))),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Square Icon
                              Container(
                                width: 48,
                                height: 48,
                                decoration: BoxDecoration(
                                  color: iconBgColor,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(Icons.build_rounded, color: iconColor, size: 24),
                              ),
                              const SizedBox(width: 16),
                              // Title and details
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Expanded(
                                          child: AiTranslatedText(
                                            jobType,
                                            style: TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.w800,
                                              color: isDark ? Colors.white : Colors.black87,
                                            ),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                        AiTranslatedText(
                                          '#J-$jobId',
                                          style: TextStyle(
                                            color: Colors.blue.shade600,
                                            fontWeight: FontWeight.w600,
                                            fontSize: 13,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    Row(
                                      children: [
                                        Icon(Icons.location_on_outlined, size: 14, color: Colors.grey.shade500),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: AiTranslatedText(
                                            outletName,
                                            style: TextStyle(
                                              color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
                                              fontSize: 13,
                                            ),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Row(
                                      children: [
                                        Icon(Icons.access_time_rounded, size: 14, color: Colors.grey.shade500),
                                        const SizedBox(width: 4),
                                        AiTranslatedText(
                                          startDate != null 
                                            ? 'Today, ${startDate.hour.toString().padLeft(2, '0')}:${startDate.minute.toString().padLeft(2, '0')} ${startDate.hour >= 12 ? 'PM' : 'AM'}'
                                            : 'Not Scheduled',
                                          style: TextStyle(
                                            color: isDark ? Colors.grey.shade400 : Colors.grey.shade600,
                                            fontSize: 13,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 16),
                          
                          // Bottom row with buttons/badges
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              // Badges (Left)
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (job['priority'] == 'High' || isOverdue)
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                      decoration: BoxDecoration(
                                        color: Colors.red.shade50,
                                        borderRadius: BorderRadius.circular(4),
                                      ),
                                      child: Row(
                                        children: [
                                          Icon(Icons.priority_high_rounded, color: Colors.red.shade600, size: 12),
                                          const SizedBox(width: 4),
                                          Text(AppLocalizations.of(context)!.highPriority,
                                            style: TextStyle(
                                              color: Colors.red.shade700,
                                              fontSize: 10,
                                              fontWeight: FontWeight.w800,
                                              letterSpacing: 0.5,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                ],
                              ),
                              // Buttons (Right)
                              if (!isActive)
                                ElevatedButton(
                                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => JobDetailsScreen(job: job))),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.blue.shade600,
                                    foregroundColor: Colors.white,
                                    elevation: 0,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 0),
                                    minimumSize: const Size(0, 36),
                                  ),
                                  child: Text(AppLocalizations.of(context)!.accept, style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
                                )
                              else
                                OutlinedButton(
                                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => JobDetailsScreen(job: job))),
                                  style: OutlinedButton.styleFrom(
                                    foregroundColor: Colors.orange.shade700,
                                    side: BorderSide(color: Colors.orange.shade200),
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                                    padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 0),
                                    minimumSize: const Size(0, 36),
                                    backgroundColor: Colors.orange.shade50,
                                  ),
                                  child: Text(AppLocalizations.of(context)!.kContinue, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                                ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildQuickActions(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          Expanded(child: _buildQuickActionItem(
            context, 
            AppLocalizations.of(context)!.punchInOut, 
            Icons.access_time_filled_rounded, 
            Colors.green,
            () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PunchScreen())),
          )),
          Expanded(child: _buildQuickActionItem(
            context, 
            AppLocalizations.of(context)!.viewReport, 
            Icons.assignment_rounded, 
            Colors.purple,
            () => Navigator.push(context, MaterialPageRoute(builder: (_) => ReportsScreen(stats: widget.stats))),
          )),
          Expanded(child: _buildQuickActionItem(
            context, 
            AppLocalizations.of(context)!.addExpense, 
            Icons.receipt_long_rounded, 
            Colors.orange,
            () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AddExpenseScreen())),
          )),
        ],
      ),
    );
  }

  Widget _buildQuickActionItem(BuildContext context, String label, IconData icon, MaterialColor color, VoidCallback onTap) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        color: isDark ? Theme.of(context).colorScheme.surface : Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: isDark ? Colors.grey.shade800 : Colors.grey.shade100),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.02),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 4),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: color.shade500,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(icon, color: Colors.white, size: 24),
                ),
                const SizedBox(height: 12),
                AiTranslatedText(
                  label,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                    color: isDark ? Colors.white : Colors.black87,
                    height: 1.2,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
