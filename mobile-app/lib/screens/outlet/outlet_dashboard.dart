import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/outlet/manage_geofence_screen.dart';
import 'package:technician_alignment/screens/outlet/outlet_job_detail_screen.dart';
import 'package:technician_alignment/screens/outlet/outlet_job_board_tab.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:technician_alignment/widgets/summary_card.dart';
import 'package:technician_alignment/widgets/global_app_bar.dart';
import 'package:technician_alignment/widgets/global_drawer.dart';

class OutletDashboard extends StatefulWidget {
  const OutletDashboard({super.key});

  @override
  State<OutletDashboard> createState() => _OutletDashboardState();
}

class _OutletDashboardState extends State<OutletDashboard> {
  int _selectedIndex = 0;
  List<dynamic> _jobs = [];
  bool _isLoading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchOutletJobs();
  }

  Future<void> _fetchOutletJobs() async {
    try {
      final jobs = await ApiService().getOutletJobs();
      if (mounted) {
        setState(() {
          _jobs = jobs;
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

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: const GlobalAppBar(),
      endDrawer: const GlobalDrawer(),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _fetchOutletJobs,
          child: IndexedStack(
            index: _selectedIndex,
            children: [
              _buildOverviewTab(context, colorScheme, isDark),
              OutletJobBoardTab(jobs: _jobs, onRefresh: _fetchOutletJobs),
            ],
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) {
          HapticFeedback.selectionClick();
          setState(() => _selectedIndex = index);
        },
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.dashboard_outlined),
            selectedIcon: const Icon(Icons.dashboard_rounded),
            label: AppLocalizations.of(context)!.overview,
          ),
          NavigationDestination(
            icon: const Icon(Icons.view_kanban_outlined),
            selectedIcon: const Icon(Icons.view_kanban_rounded),
            label: AppLocalizations.of(context)!.jobBoard,
          ),
        ],
      ),
    );
  }

  Widget _buildOverviewTab(
    BuildContext context,
    ColorScheme colorScheme,
    bool isDark,
  ) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());
    if (_error != null) return Center(child: Text('Error: $_error'));

    final activeInternal = _jobs
        .where(
          (j) =>
              j['isExternal'] == false &&
              j['state'] != 'Completed' &&
              j['state'] != 'Cancelled',
        )
        .length;
    final activeExternal = _jobs
        .where(
          (j) =>
              j['isExternal'] == true &&
              j['state'] != 'Completed' &&
              j['state'] != 'Cancelled',
        )
        .length;

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Outlet Status Header (Glassmorphic)
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: isDark
                    ? [Colors.blue.withAlpha(40), Colors.transparent]
                    : [Colors.blue.withAlpha(20), Colors.transparent],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isDark ? Colors.white12 : Colors.black12,
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.blue.withAlpha(30),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.storefront_rounded, color: Colors.blue, size: 32),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppLocalizations.of(context)!.outletStatus,
                        style: TextStyle(fontSize: 14, color: Colors.grey),
                      ),
                      Text(
                        AppLocalizations.of(context)!.operational,
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.bold,
                              color: isDark ? Colors.white : Colors.black87,
                            ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 28),

          // Urgent Action Banners
          if (_jobs.any((j) => j['state'] == 'OnSite' && j['isExternal'] == false))
            Container(
              margin: const EdgeInsets.only(bottom: 28),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.orange.withAlpha(20),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: Colors.orange.withAlpha(50)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.warning_amber_rounded, color: Colors.orange),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      AppLocalizations.of(context)!.actionRequiredOnsite,
                      style: TextStyle(color: Colors.orange, fontWeight: FontWeight.bold),
                    ),
                  ),
                  TextButton(
                    onPressed: () {
                      setState(() => _selectedIndex = 1); // Go to internal jobs
                    },
                    child: Text(AppLocalizations.of(context)!.view, style: TextStyle(color: Colors.orange)),
                  ),
                ],
              ),
            ),

          // Summary section
          Text(
            AppLocalizations.of(context)!.jobSummary,
            style: Theme.of(
              context,
            ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: SummaryCard(
                  title: AppLocalizations.of(context)!.activeInternal,
                  value: '$activeInternal',
                  icon: Icons.engineering_rounded,
                  color: Colors.blue,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: SummaryCard(
                  title: AppLocalizations.of(context)!.activeExternal,
                  value: '$activeExternal',
                  icon: Icons.business_center_rounded,
                  color: Colors.orange,
                ),
              ),
            ],
          ),
          const SizedBox(height: 28),

          // Quick actions section
          Text(
            AppLocalizations.of(context)!.quickActions,
            style: Theme.of(
              context,
            ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () {
                    Navigator.push(
                      context,
                      MaterialPageRoute(
                        builder: (_) => const ManageGeofenceScreen(),
                      ),
                    );
                  },
                  icon: const Icon(Icons.location_on_rounded),
                  label: Text(
                    AppLocalizations.of(context)!.setupGeofence,
                    textAlign: TextAlign.center,
                  ),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: colorScheme.primaryContainer,
                    foregroundColor: colorScheme.onPrimaryContainer,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 32),

          // Active Jobs list overview
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                AppLocalizations.of(context)!.recentActiveJobs,
                style: Theme.of(
                  context,
                ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
              ),
              TextButton(
                onPressed: () => setState(() => _selectedIndex = 1),
                child: Text(AppLocalizations.of(context)!.seeAll),
              ),
            ],
          ),
          const SizedBox(height: 8),
          if (_jobs.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32.0),
                child: Text(
                  AppLocalizations.of(context)!.noActiveJobs,
                  style: const TextStyle(color: Colors.grey),
                ),
              ),
            )
          else
            ..._jobs.take(4).map((job) => _buildJobCard(context, job)),
        ],
      ),
    );
  }

  Widget _buildJobCard(BuildContext context, Map<String, dynamic> job) {
    final isExternal = job['isExternal'] == true;
    final state = job['state'] ?? 'Created';
    final priority = job['priority'] ?? 'Medium';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: CircleAvatar(
          backgroundColor: isExternal
              ? Colors.orange.withAlpha(20)
              : Colors.blue.withAlpha(20),
          child: Icon(
            isExternal
                ? Icons.business_center_rounded
                : Icons.engineering_rounded,
            color: isExternal ? Colors.orange : Colors.blue,
          ),
        ),
        title: Text(
          job['jobType']?['name'] ?? 'General Align',
          style: const TextStyle(fontWeight: FontWeight.bold),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 4),
            Text(
              job['description'] ?? '',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13),
            ),
            const SizedBox(height: 4),
            Text(
              AppLocalizations.of(context)!.priorityAndStatus(priority, Formatters.formatJobState(context, state)),
              style: const TextStyle(fontSize: 11, color: Colors.grey),
            ),
          ],
        ),
        trailing: const Icon(Icons.chevron_right),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => OutletJobDetailScreen(job: job),
            ),
          );
        },
      ),
    );
  }
}
