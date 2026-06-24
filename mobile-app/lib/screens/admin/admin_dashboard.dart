import 'dart:async';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:technician_alignment/widgets/global_app_bar.dart';
import 'package:technician_alignment/widgets/global_drawer.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/screens/admin/team_analytics_tab.dart';
import 'package:technician_alignment/screens/admin/views/admin_overview_view.dart';
import 'package:technician_alignment/screens/admin/views/subadmin_overview_view.dart';
import 'package:technician_alignment/screens/admin/views/operations_overview_view.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/screens/admin/views/admin_job_detail_screen.dart';
import 'onboard_user_screen.dart';
import 'select_ticket_screen.dart';

class AdminDashboard extends StatefulWidget {
  const AdminDashboard({super.key});

  @override
  State<AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends State<AdminDashboard> {
  int _selectedIndex = 0;
  List<dynamic> _jobs = [];
  List<dynamic> _technicians = [];
  List<dynamic> _outlets = [];
  bool _isLoading = true;

  // Search & Filter state for Jobs Board
  String _jobSearchQuery = '';
  String _selectedPriority = 'All';
  String _selectedState = 'All';

  final MapController _mapController = MapController();
  Timer? _liveTrackingTimer;
  String? _trackedTechnicianId;

  @override
  void initState() {
    super.initState();
    _fetchAdminData();
    if (_selectedIndex == 2) {
      _startLiveTracking();
    }
  }

  @override
  void dispose() {
    _stopLiveTracking();
    super.dispose();
  }

  void _startLiveTracking() {
    _stopLiveTracking();
    _liveTrackingTimer = Timer.periodic(const Duration(seconds: 10), (_) async {
      try {
        final api = ApiService();
        final techs = await api.getTechnicianLocations();
        if (mounted) {
          setState(() {
            _technicians = techs;
          });
          if (_trackedTechnicianId != null) {
            try {
              final tech = _technicians.firstWhere((t) => t['id']?.toString() == _trackedTechnicianId, orElse: () => null);
              if (tech != null) {
                final lat = double.tryParse(tech['lastLocationLat']?.toString() ?? '');
                final lng = double.tryParse(tech['lastLocationLng']?.toString() ?? '');
                if (lat != null && lng != null) {
                  _mapController.move(LatLng(lat, lng), _mapController.camera.zoom);
                }
              }
            } catch (_) {}
          }
        }
      } catch (e) {
        // Silently ignore for live polling
      }
    });
  }

  void _stopLiveTracking() {
    _liveTrackingTimer?.cancel();
    _liveTrackingTimer = null;
  }

  Future<void> _fetchAdminData() async {
    if (mounted) setState(() => _isLoading = true);
    try {
      final api = ApiService();
      final jobs = await api
          .getOutletJobs(); // Admin gets all jobs from this endpoint
      final techs = await api.getTechnicianLocations();
      final outlets = await api.getOutlets();

      if (mounted) {
        setState(() {
          _jobs = jobs;
          _technicians = techs;
          _outlets = outlets;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
        ErrorHandler.showErrorSnackbar(
          context,
          'Failed to fetch admin data: $e',
        );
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
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _fetchAdminData,
              child: _buildBody(colorScheme, isDark),
            ),
      floatingActionButton: (_selectedIndex == 0 || _selectedIndex == 1)
          ? FloatingActionButton.extended(
              onPressed: () async {
                HapticFeedback.lightImpact();
                final created = await Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const SelectTicketScreen()),
                );
                if (created == true) {
                  _fetchAdminData();
                }
              },
              label: Text(AppLocalizations.of(context)!.createJob),
              icon: const Icon(Icons.add_task_rounded),
            )
          : null,
      bottomNavigationBar: _buildBottomNavBar(colorScheme),
    );
  }

  // ── Body Builder ───────────────────────────────────────────

  Widget _buildBody(ColorScheme colorScheme, bool isDark) {
    switch (_selectedIndex) {
      case 0:
        return _buildOverviewTab(colorScheme, isDark);
      case 1:
        return _buildJobsTab(colorScheme, isDark);
      case 2:
        return _buildMapTab(colorScheme, isDark);
      case 3:
        return const TeamAnalyticsTab();
      default:
        return const SizedBox.shrink();
    }
  }

  // ── Overview Tab ───────────────────────────────────────────

  Widget _buildOverviewTab(ColorScheme colorScheme, bool isDark) {
    final activeJobsCount = _jobs
        .where((j) => !['Completed', 'Cancelled'].contains(j['state']))
        .length;
    final activeTechsCount = _technicians
        .where((t) => t['lastLocationLat'] != null)
        .length;

    final heroBanner = Container(
            margin: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: isDark
                    ? [
                        colorScheme.primary.withValues(alpha: 0.8),
                        colorScheme.primary.withValues(alpha: 0.4),
                      ]
                    : [colorScheme.primary, colorScheme.secondary],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(28),
              boxShadow: isDark
                  ? []
                  : [
                      BoxShadow(
                        color: colorScheme.primary.withValues(alpha: 0.3),
                        blurRadius: 20,
                        offset: const Offset(0, 10),
                      ),
                    ],
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _buildHeroStat(
                  AppLocalizations.of(context)!.adminActiveJobs,
                  activeJobsCount.toString(),
                  Icons.work_rounded,
                  Colors.white,
                ),
                Container(
                  width: 1,
                  height: 40,
                  color: Colors.white.withValues(alpha: 0.3),
                ),
                _buildHeroStat(
                  AppLocalizations.of(context)!.adminOutlets,
                  _outlets.length.toString(),
                  Icons.storefront_rounded,
                  Colors.white,
                ),
                Container(
                  width: 1,
                  height: 40,
                  color: Colors.white.withValues(alpha: 0.3),
                ),
                _buildHeroStat(
                  AppLocalizations.of(context)!.adminOnline,
                  activeTechsCount.toString(),
                  Icons.people_rounded,
                  Colors.white,
                ),
              ],
            ),
          );

          // Quick Actions Grid
          final quickActions = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(
              AppLocalizations.of(context)!.quickActions,
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Expanded(
                  child: _buildActionCard(
                    icon: Icons.add_task_rounded,
                    label: AppLocalizations.of(context)!.createJob,
                    color: Colors.blueAccent,
                    onTap: () async {
                      HapticFeedback.lightImpact();
                      final created = await Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => const SelectTicketScreen(),
                        ),
                      );
                      if (created == true) _fetchAdminData();
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildActionCard(
                    icon: Icons.person_add_rounded,
                    label: AppLocalizations.of(context)!.onboard,
                    color: Colors.orangeAccent,
                    onTap: () {
                      HapticFeedback.lightImpact();
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => const OnboardUserScreen(),
                        ),
                      );
                    },
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _buildActionCard(
                    icon: Icons.map_rounded,
                    label: AppLocalizations.of(context)!.locateTechs,
                    color: Colors.teal,
                    onTap: () => setState(() => _selectedIndex = 2),
                  ),
                ),
              ],
            ),
          ),
        ],
      ).animate().fadeIn(duration: 500.ms).slideY(begin: 0.1);

    final userRole = context.watch<AuthProvider>().user?['role'];

    if (userRole == 'sub_admin') {
      return SubAdminOverviewView(
        jobs: _jobs,
        technicians: _technicians,
        outlets: _outlets,
        heroBanner: heroBanner,
        quickActions: quickActions,
      );
    } else if (userRole == 'operations') {
      return OperationsOverviewView(
        jobs: _jobs,
        technicians: _technicians,
        outlets: _outlets,
        heroBanner: heroBanner,
        quickActions: quickActions,
      );
    } else {
      return AdminOverviewView(
        jobs: _jobs,
        technicians: _technicians,
        outlets: _outlets,
        heroBanner: heroBanner,
        quickActions: quickActions,
      );
    }
  }

  Widget _buildHeroStat(
    String label,
    String value,
    IconData icon,
    Color color,
  ) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: color.withValues(alpha: 0.9), size: 28),
        const SizedBox(height: 8),
        Text(
          value,
          style: TextStyle(
            color: color,
            fontSize: 26,
            fontWeight: FontWeight.w800,
            height: 1,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            color: color.withValues(alpha: 0.9),
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }

  Widget _buildActionCard({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 8),
        decoration: BoxDecoration(
          color: isDark ? color.withValues(alpha: 0.1) : Colors.white,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: color.withValues(alpha: isDark ? 0.3 : 0.1),
            width: 1.5,
          ),
          boxShadow: isDark
              ? []
              : [
                  BoxShadow(
                    color: color.withValues(alpha: 0.05),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
        ),
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.15),
                shape: BoxShape.circle,
              ),
              child: Icon(icon, color: color, size: 26),
            ),
            const SizedBox(height: 16),
            Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }



  // ── Jobs Tab ───────────────────────────────────────────────

  Widget _buildJobsTab(ColorScheme colorScheme, bool isDark) {
    // Apply Filters
    final filteredJobs = _jobs.where((job) {
      final matchesSearch =
          _jobSearchQuery.isEmpty ||
          (job['description']?.toString().toLowerCase().contains(
                _jobSearchQuery.toLowerCase(),
              ) ??
              false) ||
          (job['outlet']?['name']?.toString().toLowerCase().contains(
                _jobSearchQuery.toLowerCase(),
              ) ??
              false) ||
          (job['jobType']?['name']?.toString().toLowerCase().contains(
                _jobSearchQuery.toLowerCase(),
              ) ??
              false);

      final matchesPriority =
          _selectedPriority == 'All' || job['priority'] == _selectedPriority;
      final matchesState =
          _selectedState == 'All' ||
          (_selectedState == 'Active' &&
              !['Completed', 'Cancelled'].contains(job['state'])) ||
          (job['state'] == _selectedState);

      return matchesSearch && matchesPriority && matchesState;
    }).toList();

    return Column(
      children: [
        // Search & Filter Panel
        Container(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 16),
          decoration: BoxDecoration(
            color: colorScheme.surface,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: isDark ? 0.2 : 0.02),
                blurRadius: 10,
                offset: const Offset(0, 5),
              )
            ],
          ),
          child: Column(
            children: [
              TextField(
                onChanged: (val) => setState(() => _jobSearchQuery = val),
                decoration: InputDecoration(
                  hintText: AppLocalizations.of(context)!.searchJobsPlaceholder,
                  hintStyle: TextStyle(color: colorScheme.onSurfaceVariant.withValues(alpha: 0.7)),
                  prefixIcon: Icon(Icons.search_rounded, color: colorScheme.primary),
                  filled: true,
                  fillColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
                  contentPadding: const EdgeInsets.symmetric(vertical: 16),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(20),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              // Priority Filter Chips
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                physics: const BouncingScrollPhysics(),
                child: Row(
                  children: ['All', 'Urgent', 'High', 'Medium', 'Low'].map((p) {
                    final isSel = _selectedPriority == p;
                    return Padding(
                      padding: const EdgeInsets.only(right: 8.0),
                      child: ChoiceChip(
                        label: Text(
                          p == 'All' ? AppLocalizations.of(context)!.filterAll :
                          p == 'Urgent' ? AppLocalizations.of(context)!.filterUrgent :
                          p == 'High' ? AppLocalizations.of(context)!.filterHigh :
                          p == 'Medium' ? AppLocalizations.of(context)!.filterMedium :
                          AppLocalizations.of(context)!.filterLow
                        ),
                        selected: isSel,
                        showCheckmark: false,
                        selectedColor: colorScheme.primary,
                        backgroundColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                        labelStyle: TextStyle(
                          color: isSel ? colorScheme.onPrimary : colorScheme.onSurfaceVariant,
                          fontWeight: isSel ? FontWeight.bold : FontWeight.w600,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(20),
                          side: BorderSide(color: isSel ? Colors.transparent : colorScheme.outline.withValues(alpha: 0.2)),
                        ),
                        onSelected: (val) {
                          setState(() => _selectedPriority = p);
                        },
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 8),
              // Status Filter Chips
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                physics: const BouncingScrollPhysics(),
                child: Row(
                  children:
                      [
                        'All',
                        'Active',
                        'Created',
                        'Assigned',
                        'InProgress',
                        'Completed',
                        'Cancelled',
                      ].map((s) {
                        final isSel = _selectedState == s;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8.0),
                          child: ChoiceChip(
                            label: Text(
                              s == 'All' ? AppLocalizations.of(context)!.filterAll :
                              s == 'Active' ? AppLocalizations.of(context)!.filterActive :
                              s == 'Created' ? AppLocalizations.of(context)!.filterCreated :
                              s == 'Assigned' ? AppLocalizations.of(context)!.filterAssigned :
                              s == 'InProgress' ? AppLocalizations.of(context)!.inProgress :
                              s == 'Completed' ? AppLocalizations.of(context)!.stateCompleted :
                              s == 'Cancelled' ? AppLocalizations.of(context)!.stateCancelled : s
                            ),
                            selected: isSel,
                            showCheckmark: false,
                            selectedColor: colorScheme.secondary,
                            backgroundColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5) : Colors.white,
                            labelStyle: TextStyle(
                              color: isSel ? colorScheme.onSecondary : colorScheme.onSurfaceVariant,
                              fontWeight: isSel ? FontWeight.bold : FontWeight.w600,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                              side: BorderSide(color: isSel ? Colors.transparent : colorScheme.outline.withValues(alpha: 0.2)),
                            ),
                            onSelected: (val) {
                              setState(() => _selectedState = s);
                            },
                          ),
                        );
                      }).toList(),
                ),
              ),
            ],
          ),
        ),

        Expanded(
          child: filteredJobs.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.search_off_rounded, size: 64, color: colorScheme.onSurfaceVariant.withValues(alpha: 0.5)),
                      const SizedBox(height: 16),
                      Text(
                        AppLocalizations.of(context)!.noJobsFound,
                        style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 16, fontWeight: FontWeight.w500),
                      ),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 20,
                  ),
                  physics: const BouncingScrollPhysics(),
                  itemCount: filteredJobs.length,
                  itemBuilder: (context, index) {
                    return _buildJobCard(
                      filteredJobs[index],
                      colorScheme,
                      isDark,
                    ).animate().fadeIn(duration: 300.ms, delay: (50 * index).ms).slideY(begin: 0.1);
                  },
                ),
        ),
      ],
    );
  }

  Widget _buildJobCard(
    Map<String, dynamic> job,
    ColorScheme colorScheme,
    bool isDark,
  ) {
    final outlet = job['outlet'] ?? {};
    final jobType = job['jobType'] ?? {};
    final tech = job['technician'] ?? {};
    final priority = job['priority']?.toString() ?? 'Medium';
    final state = job['state']?.toString() ?? 'Created';

    Color priorityColor = Colors.blue;
    if (priority == 'Urgent') priorityColor = Colors.red;
    if (priority == 'High') priorityColor = Colors.orange;
    if (priority == 'Low') priorityColor = Colors.grey;

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(
          color: isDark ? Colors.white.withValues(alpha: 0.05) : Colors.black.withValues(alpha: 0.05),
          width: 1,
        ),
        boxShadow: [
          if (!isDark)
            BoxShadow(
              color: priorityColor.withValues(alpha: 0.05),
              blurRadius: 15,
              offset: const Offset(0, 8),
            ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: () async {
            HapticFeedback.lightImpact();
            final result = await Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => AdminJobDetailScreen(job: job)),
            );
            if (result == true) {
              _fetchAdminData();
            }
          },
          child: Padding(
            padding: const EdgeInsets.all(20.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top Row: Badges
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: priorityColor.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: priorityColor.withValues(alpha: 0.2)),
                      ),
                      child: Text(
                        priority.toUpperCase(),
                        style: TextStyle(
                          color: priorityColor,
                          fontSize: 10,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: colorScheme.secondaryContainer.withValues(alpha: 0.5),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        state,
                        style: TextStyle(
                          color: colorScheme.onSecondaryContainer,
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                // Title
                Text(
                  jobType['name'] ?? 'General Service',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 18,
                    color: colorScheme.onSurface,
                  ),
                ),
                const SizedBox(height: 8),
                // Description
                Text(
                  job['description'] ?? '',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: colorScheme.onSurfaceVariant,
                    fontSize: 14,
                    height: 1.4,
                  ),
                ),
                const SizedBox(height: 16),
                Divider(color: colorScheme.outlineVariant.withValues(alpha: 0.5), height: 1),
                const SizedBox(height: 16),
                // Bottom Info
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: colorScheme.primaryContainer.withValues(alpha: 0.3),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(Icons.storefront_rounded, size: 16, color: colorScheme.primary),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        outlet['name'] ?? 'Unassigned Outlet',
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: (tech['name'] != null ? Colors.green : Colors.orange).withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(Icons.person_rounded, size: 16, color: tech['name'] != null ? Colors.green : Colors.orange),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        tech['name'] != null ? 'Tech: ${tech['name']}' : AppLocalizations.of(context)!.unassignedNeedsAlignment,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: tech['name'] != null ? colorScheme.onSurface : Colors.orange,
                        ),
                      ),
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

  // ── Map Tab ────────────────────────────────────────────────

  Widget _buildMapTab(ColorScheme colorScheme, bool isDark) {
    // Collect coordinates of all active technicians and outlets
    final markers = <Marker>[];
    
    final internalTechs = _technicians.where((tech) => tech['role'] == 'internal_technician').toList();

    // Outlets pins (red)
    for (var outlet in _outlets) {
      final lat = double.tryParse(outlet['lat']?.toString() ?? '');
      final lng = double.tryParse(
        (outlet['long'] ?? outlet['lng'])?.toString() ?? '',
      );
      if (lat != null && lng != null) {
        markers.add(
          Marker(
            point: LatLng(lat, lng),
            width: 40,
            height: 40,
            child: GestureDetector(
              onTap: () {
                _showOutletDetails(outlet, colorScheme);
              },
              child: const Icon(
                Icons.storefront_rounded,
                color: Colors.red,
                size: 32,
              ),
            ),
          ),
        );
      }
    }

    // Technicians pins (blue for active/transit, green for onsite, grey for idle)
    for (var tech in internalTechs) {
      final lat = double.tryParse(tech['lastLocationLat']?.toString() ?? '');
      final lng = double.tryParse(tech['lastLocationLng']?.toString() ?? '');
      if (lat != null && lng != null) {
        final activeJobs = tech['assignedJobs'] as List? ?? [];
        final hasActiveJob = activeJobs.isNotEmpty;
        final state = hasActiveJob
            ? activeJobs[0]['state']?.toString()
            : 'Idle';

        Color techColor = Colors.grey;
        if (state == 'EnRoute') techColor = Colors.blue;
        if (state == 'OnSite' || state == 'InProgress') {
          techColor = Colors.green;
        }

        markers.add(
          Marker(
            point: LatLng(lat, lng),
            width: 45,
            height: 45,
            child: GestureDetector(
              onTap: () {
                _showTechDetails(tech, colorScheme);
              },
              child: Container(
                decoration: BoxDecoration(
                  color: techColor.withAlpha(40),
                  shape: BoxShape.circle,
                  border: Border.all(color: techColor, width: 2),
                ),
                child: const Icon(
                  Icons.directions_walk_rounded,
                  color: Colors.black54,
                  size: 24,
                ),
              ),
            ),
          ),
        );
      }
    }

    // Determine initial center: default to Delhi coordinates or first outlet if available
    LatLng initialCenter = const LatLng(28.6139, 77.2090);
    if (_outlets.isNotEmpty) {
      final lat = double.tryParse(_outlets[0]['lat']?.toString() ?? '');
      final lng = double.tryParse(
        (_outlets[0]['long'] ?? _outlets[0]['lng'])?.toString() ?? '',
      );
      if (lat != null && lng != null) {
        initialCenter = LatLng(lat, lng);
      }
    }

    return Stack(
      children: [
        FlutterMap(
          mapController: _mapController,
          options: MapOptions(initialCenter: initialCenter, initialZoom: 11.0),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'com.mysteryrooms.technician_alignment',
            ),
            MarkerLayer(markers: markers),
          ],
        ),
        Positioned(
          top: 16,
          left: 16,
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: colorScheme.surface.withAlpha(220),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: colorScheme.onSurface.withAlpha(20)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  margin: const EdgeInsets.only(bottom: 12),
                  decoration: BoxDecoration(
                    color: colorScheme.surface,
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: colorScheme.outlineVariant),
                  ),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: _trackedTechnicianId,
                      isDense: true,
                      hint: const Text('Track Technician', style: TextStyle(fontSize: 12)),
                      items: [
                        DropdownMenuItem<String>(
                          value: null,
                          child: Text(AppLocalizations.of(context)!.mapAllOverview, style: const TextStyle(fontSize: 12)),
                        ),
                        ...internalTechs.map((tech) {
                          return DropdownMenuItem<String>(
                            value: tech['id']?.toString(),
                            child: Text(tech['name'] ?? 'Tech ${tech['id']}', style: const TextStyle(fontSize: 12)),
                          );
                        }).toList(),
                      ],
                      onChanged: (val) {
                        setState(() { _trackedTechnicianId = val; });
                        if (val != null) {
                          final tech = internalTechs.firstWhere((t) => t['id']?.toString() == val, orElse: () => null);
                          if (tech != null) {
                            final lat = double.tryParse(tech['lastLocationLat']?.toString() ?? '');
                            final lng = double.tryParse(tech['lastLocationLng']?.toString() ?? '');
                            if (lat != null && lng != null) {
                              _mapController.move(LatLng(lat, lng), 14.0);
                            }
                          }
                        }
                      },
                    ),
                  ),
                ),
                Row(
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: const BoxDecoration(
                        color: Colors.red,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      AppLocalizations.of(context)!.adminOutlets,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: const BoxDecoration(
                        color: Colors.blue,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      AppLocalizations.of(context)!.techsTransit,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: const BoxDecoration(
                        color: Colors.green,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      AppLocalizations.of(context)!.techsOnSite,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Row(
                  children: [
                    Container(
                      width: 12,
                      height: 12,
                      decoration: const BoxDecoration(
                        color: Colors.grey,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      AppLocalizations.of(context)!.techsIdle,
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  void _showTechDetails(Map<String, dynamic> tech, ColorScheme colorScheme) {
    final activeJobs = tech['assignedJobs'] as List? ?? [];
    final hasActiveJob = activeJobs.isNotEmpty;
    final activeJob = hasActiveJob ? activeJobs[0] : null;

    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  UserAvatar(
                    radius: 28,
                    photoUrl: tech['profilePhotoUrl'],
                    name: tech['name'],
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          tech['name'] ?? '',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          'Rating: ${tech['ratingAvg'] ?? "0.0"} (${tech['ratingCount'] ?? 0} reviews)',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    icon: const Icon(
                      Icons.phone_in_talk_rounded,
                      color: Colors.green,
                    ),
                    onPressed: () =>
                        launchUrl(Uri.parse('tel:${tech['phone']}')),
                  ),
                ],
              ),
              const Divider(height: 32),
              Text(
                'Current Status',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: colorScheme.primary,
                  fontSize: 13,
                ),
              ),
              const SizedBox(height: 8),
              if (activeJob != null) ...[
                Text(
                  'Job: ${activeJob['jobType']?['name'] ?? "Repair"}',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 4),
                Text(
                  'Outlet: ${activeJob['outlet']?['name'] ?? ""}',
                  style: const TextStyle(fontSize: 13),
                ),
                const SizedBox(height: 4),
                Text(
                  'State: ${activeJob['state']}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: Colors.blue,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ] else ...[
                const Text(
                  'Idle — No active job assigned right now.',
                  style: TextStyle(fontStyle: FontStyle.italic),
                ),
              ],
              const SizedBox(height: 24),
            ],
          ),
        );
      },
    );
  }

  void _showOutletDetails(
    Map<String, dynamic> outlet,
    ColorScheme colorScheme,
  ) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return Padding(
          padding: const EdgeInsets.all(24.0),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.red.withAlpha(30),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(
                      Icons.storefront,
                      color: Colors.red,
                      size: 32,
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          outlet['name'] ?? '',
                          style: const TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          'Code: ${outlet['code'] ?? ""}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const Divider(height: 32),
              Text(
                'Contact Information',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: colorScheme.primary,
                  fontSize: 13,
                ),
              ),
              const SizedBox(height: 8),
              Text('Contact Person: ${outlet['contactPerson'] ?? ""}'),
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text('Phone: ${outlet['primaryPhone'] ?? ""}'),
                  IconButton(
                    icon: const Icon(
                      Icons.phone_rounded,
                      color: Colors.green,
                      size: 20,
                    ),
                    onPressed: () =>
                        launchUrl(Uri.parse('tel:${outlet['primaryPhone']}')),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                'Address: ${outlet['address'] ?? ""}, ${outlet['city'] ?? ""}',
              ),
              const SizedBox(height: 24),
            ],
          ),
        );
      },
    );
  }

  // ── Bottom Navigation ───────────────────────────────────────

  Widget _buildBottomNavBar(ColorScheme colorScheme) {
    return Container(
      margin: EdgeInsets.zero,
      decoration: BoxDecoration(
        color: colorScheme.surface.withAlpha(210),
        boxShadow: [
          BoxShadow(
            color: colorScheme.shadow.withAlpha(38),
            blurRadius: 20,
            offset: const Offset(
              0,
              -5,
            ), // changed offset so shadow shows above it
          ),
        ],
      ),
      child: ClipRRect(
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
          child: SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _buildNavItem(
                    0,
                    Icons.dashboard_rounded,
                    Icons.dashboard_outlined,
                    AppLocalizations.of(context)!.overview,
                    colorScheme,
                  ),
                  _buildNavItem(
                    1,
                    Icons.business_center_rounded,
                    Icons.business_center_outlined,
                    AppLocalizations.of(context)!.jobBoard,
                    colorScheme,
                  ),
                  _buildNavItem(
                    2,
                    Icons.map_rounded,
                    Icons.map_outlined,
                    AppLocalizations.of(context)!.liveMap,
                    colorScheme,
                  ),
                  _buildNavItem(
                    3,
                    Icons.people_alt_rounded,
                    Icons.people_alt_outlined,
                    AppLocalizations.of(context)!.team,
                    colorScheme,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildNavItem(
    int index,
    IconData selectedIcon,
    IconData unselectedIcon,
    String label,
    ColorScheme colorScheme,
  ) {
    final isSelected = _selectedIndex == index;
    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        setState(() => _selectedIndex = index);
        if (index == 2) {
          _startLiveTracking();
        } else {
          _stopLiveTracking();
        }
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 300),
        padding: EdgeInsets.symmetric(
          horizontal: isSelected ? 16 : 12,
          vertical: 10,
        ),
        decoration: BoxDecoration(
          color: isSelected ? colorScheme.primaryContainer : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              isSelected ? selectedIcon : unselectedIcon,
              color: isSelected
                  ? colorScheme.primary
                  : colorScheme.onSurfaceVariant,
              size: 22,
            ),
            AnimatedSize(
              duration: const Duration(milliseconds: 200),
              curve: Curves.easeInOut,
              child: isSelected
                  ? Padding(
                      padding: const EdgeInsets.only(left: 6.0),
                      child: Text(
                        label,
                        style: TextStyle(
                          color: colorScheme.primary,
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      ),
                    )
                  : const SizedBox.shrink(),
            ),
          ],
        ),
      ),
    );
  }
}
