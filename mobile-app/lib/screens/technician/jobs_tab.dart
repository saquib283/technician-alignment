import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/widgets/job_card.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class JobsTab extends StatefulWidget {
  final List<dynamic> jobs;
  final bool isLoading;
  final VoidCallback? onRefresh;

  const JobsTab({
    super.key,
    required this.jobs,
    required this.isLoading,
    this.onRefresh,
  });

  @override
  State<JobsTab> createState() => _JobsTabState();
}

class _JobsTabState extends State<JobsTab> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  String? _selectedPriority;
  String? _selectedJobTypeId;
  String? _selectedOutletId;

  // Lazy loading state
  final Map<int, int> _displayedCounts = {0: 30, 1: 30, 2: 30};
  static const int _batchSize = 30;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
    _tabController.addListener(_handleTabSelection);
  }

  void _handleTabSelection() {
    if (_tabController.indexIsChanging) {
      // Optional: Reset count when switching tabs, or keep it. Let's keep it.
    }
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  void _showAdvancedFilters() {
    // Extract unique values
    final priorities = ['Urgent', 'High', 'Medium', 'Low'];
    
    final jobTypesMap = <String, String>{};
    final outletsMap = <String, String>{};
    
    for (final job in widget.jobs) {
      if (job['jobType'] != null) {
        jobTypesMap[job['jobType']['id']] = job['jobType']['name'];
      }
      if (job['outlet'] != null) {
        outletsMap[job['outlet']['id']] = job['outlet']['name'];
      }
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Theme.of(context).colorScheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setModalState) {
            final colorScheme = Theme.of(context).colorScheme;
            return DraggableScrollableSheet(
              initialChildSize: 0.6,
              minChildSize: 0.4,
              maxChildSize: 0.9,
              expand: false,
              builder: (context, scrollController) {
                return Column(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        border: Border(bottom: BorderSide(color: colorScheme.outlineVariant.withValues(alpha: 0.3))),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(AppLocalizations.of(context)!.advancedFilters, style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: colorScheme.onSurface)),
                          TextButton(
                            onPressed: () {
                              setModalState(() {
                                _selectedPriority = null;
                                _selectedJobTypeId = null;
                                _selectedOutletId = null;
                              });
                              setState(() {});
                            },
                            child: Text(AppLocalizations.of(context)!.reset),
                          ),
                        ],
                      ),
                    ),
                    Expanded(
                      child: ListView(
                        controller: scrollController,
                        padding: const EdgeInsets.all(16),
                        children: [
                          Text(AppLocalizations.of(context)!.statPriority, style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.primary)),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 8,
                            children: priorities.map((p) {
                              final isSelected = _selectedPriority == p;
                              return ChoiceChip(
                                label: AiTranslatedText(p),
                                selected: isSelected,
                                onSelected: (selected) {
                                  setModalState(() => _selectedPriority = selected ? p : null);
                                  setState(() {});
                                },
                              );
                            }).toList(),
                          ),
                          const SizedBox(height: 24),
                          
                          if (jobTypesMap.isNotEmpty) ...[
                            Text(AppLocalizations.of(context)!.jobType, style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.primary)),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              children: jobTypesMap.entries.map((entry) {
                                final isSelected = _selectedJobTypeId == entry.key;
                                return ChoiceChip(
                                  label: AiTranslatedText(entry.value),
                                  selected: isSelected,
                                  onSelected: (selected) {
                                    setModalState(() => _selectedJobTypeId = selected ? entry.key : null);
                                    setState(() {});
                                  },
                                );
                              }).toList(),
                            ),
                            const SizedBox(height: 24),
                          ],

                          if (outletsMap.isNotEmpty) ...[
                            Text(AppLocalizations.of(context)!.outlet, style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.primary)),
                            const SizedBox(height: 8),
                            Wrap(
                              spacing: 8,
                              children: outletsMap.entries.map((entry) {
                                final isSelected = _selectedOutletId == entry.key;
                                return ChoiceChip(
                                  label: AiTranslatedText(entry.value),
                                  selected: isSelected,
                                  onSelected: (selected) {
                                    setModalState(() => _selectedOutletId = selected ? entry.key : null);
                                    setState(() {});
                                  },
                                );
                              }).toList(),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                );
              },
            );
          },
        );
      },
    );
  }

  List<dynamic> _getJobsByTab(int index) {
    if (widget.jobs.isEmpty) return [];

    return widget.jobs.where((job) {
      if (_selectedPriority != null) {
        final jobPriority = job['priority']?.toString().toLowerCase() ?? '';
        final filterPriority = _selectedPriority!.toLowerCase();
        if (jobPriority != filterPriority) return false;
      }
      
      if (_selectedJobTypeId != null) {
        final jobTypeId = job['jobType']?['id']?.toString() ?? '';
        if (jobTypeId != _selectedJobTypeId) return false;
      }

      if (_selectedOutletId != null) {
        final outletId = job['outlet']?['id']?.toString() ?? '';
        if (outletId != _selectedOutletId) return false;
      }

      final state = job['state']?.toString().toLowerCase() ?? '';
      switch (index) {
        case 0: // Pending
          return ['created', 'pending', 'assigned', 'accepted'].contains(state);
        case 1: // Active
          return ['enroute', 'on the way', 'onsite', 'at location', 'inprogress', 'in progress', 'onhold', 'on hold'].contains(state.replaceAll(' ', ''));
        case 2: // Completed
          return ['completed', 'awaitingconfirmation', 'awaitingrating', 'cancelled', 'closed'].contains(state.replaceAll(' ', ''));
        default:
          return false;
      }
    }).toList();
  }

  Widget _buildJobList(List<dynamic> tabJobs, int tabIndex, IconData emptyIcon, String emptyTitle, String emptySubtitle) {
    if (widget.isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (tabJobs.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primaryContainer.withValues(alpha: 0.4),
                shape: BoxShape.circle,
              ),
              child: Icon(emptyIcon, size: 48, color: Theme.of(context).colorScheme.primary),
            ),
            const SizedBox(height: 24),
            AiTranslatedText(
              emptyTitle,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: Theme.of(context).colorScheme.onSurface,
              ),
            ),
            const SizedBox(height: 8),
            AiTranslatedText(
              emptySubtitle,
              style: TextStyle(
                fontSize: 15,
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
          ],
        ),
      );
    }

    int displayCount = _displayedCounts[tabIndex] ?? _batchSize;
    if (displayCount > tabJobs.length) {
      displayCount = tabJobs.length;
    }

    return RefreshIndicator(
      onRefresh: () async {
        if (widget.onRefresh != null) {
          widget.onRefresh!();
        }
      },
      child: NotificationListener<ScrollNotification>(
        onNotification: (ScrollNotification scrollInfo) {
          if (scrollInfo.metrics.pixels >= scrollInfo.metrics.maxScrollExtent - 200) {
            // Reached near bottom
            if (displayCount < tabJobs.length) {
              // Defer state update to avoid build collisions
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (mounted) {
                  setState(() {
                    _displayedCounts[tabIndex] = displayCount + _batchSize;
                  });
                }
              });
            }
          }
          return false;
        },
        child: ListView.builder(
          physics: const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics()),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8).copyWith(bottom: 100),
          itemCount: displayCount + (displayCount < tabJobs.length ? 1 : 0),
          itemBuilder: (context, index) {
            if (index == displayCount) {
              return const Padding(
                padding: EdgeInsets.symmetric(vertical: 16.0),
                child: Center(
                  child: SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
              );
            }

            final job = tabJobs[index];
            final scheduledDate = job['scheduledStart'] != null ? DateFormat('MMM d, h:mm a').format(DateTime.parse(job['scheduledStart']).toLocal()) : 'Unscheduled';
            final outletName = job['outlet']?['name'] ?? AppLocalizations.of(context)?.unknownOutlet ?? 'Unknown Outlet';
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: JobCard(
                title: job['jobType']?['name'] ?? AppLocalizations.of(context)?.generalJob ?? 'General Job',
                subtitle: '$outletName • $scheduledDate',
                status: job['state'] ?? 'Unknown',
                priority: job['priority'],
                icon: Icons.work_outline_rounded,
                job: job,
              ),
            );
          },
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final hasActiveFilter = _selectedPriority != null || _selectedJobTypeId != null || _selectedOutletId != null;

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: SafeArea(
        child: Column(
          children: [
            // Custom Modern Header
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(AppLocalizations.of(context)?.jobsNav ?? 'Jobs',
                    style: TextStyle(
                      fontSize: 32,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.5,
                      color: colorScheme.onSurface,
                    ),
                  ),
                  Container(
                    decoration: BoxDecoration(
                      color: hasActiveFilter ? colorScheme.primaryContainer : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                      shape: BoxShape.circle,
                    ),
                    child: IconButton(
                      icon: Icon(
                        hasActiveFilter ? Icons.filter_alt_rounded : Icons.tune_rounded, 
                        color: hasActiveFilter ? colorScheme.primary : colorScheme.onSurfaceVariant
                      ),
                      onPressed: _showAdvancedFilters,
                    ),
                  ),
                ],
              ),
            ),
            
            // Stylish Pill-Shaped Tab Bar
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
              child: Container(
                height: 46,
                decoration: BoxDecoration(
                  color: isDark ? colorScheme.surfaceContainerHighest : colorScheme.surface,
                  borderRadius: BorderRadius.circular(24),
                  border: Border.all(
                    color: colorScheme.outlineVariant.withValues(alpha: 0.3),
                  ),
                  boxShadow: isDark ? [] : [
                    BoxShadow(
                      color: colorScheme.shadow.withValues(alpha: 0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: TabBar(
                  controller: _tabController,
                  indicatorSize: TabBarIndicatorSize.tab,
                  dividerColor: Colors.transparent,
                  indicator: BoxDecoration(
                    borderRadius: BorderRadius.circular(24),
                    color: colorScheme.primary,
                    boxShadow: [
                      BoxShadow(
                        color: colorScheme.primary.withValues(alpha: 0.3),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  labelColor: colorScheme.onPrimary,
                  unselectedLabelColor: colorScheme.onSurfaceVariant,
                  labelStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                  unselectedLabelStyle: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                  tabs: [
                    Tab(text: AppLocalizations.of(context)?.tabPending ?? 'Pending'),
                    Tab(text: AppLocalizations.of(context)?.tabActive ?? 'Active'),
                    Tab(text: AppLocalizations.of(context)?.tabCompleted ?? 'Completed'),
                  ],
                ),
              ),
            ),
            
            // Tab Views with Bouncing Scroll
            Expanded(
              child: TabBarView(
                controller: _tabController,
                physics: const BouncingScrollPhysics(),
                children: [
                  _buildJobList(_getJobsByTab(0), 0, Icons.pending_actions_rounded, AppLocalizations.of(context)?.noPendingJobs ?? 'No pending jobs', AppLocalizations.of(context)?.caughtUp ?? 'You are all caught up!'),
                  _buildJobList(_getJobsByTab(1), 1, Icons.directions_run_rounded, AppLocalizations.of(context)?.noActiveJobs ?? 'No active jobs', AppLocalizations.of(context)?.readyForNextTask ?? 'Ready for your next task?'),
                  _buildJobList(_getJobsByTab(2), 2, Icons.task_alt_rounded, AppLocalizations.of(context)?.noCompletedJobs ?? 'No completed jobs', AppLocalizations.of(context)?.completedWorkAppearsHere ?? 'Your completed work will appear here.'),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
