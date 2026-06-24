import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/screens/dashboard_tab.dart';
import 'package:technician_alignment/screens/technician/jobs_tab.dart';
import 'package:technician_alignment/screens/schedule_tab.dart';
import 'package:technician_alignment/widgets/global_app_bar.dart';
import 'package:technician_alignment/widgets/global_drawer.dart';
import 'package:technician_alignment/widgets/technician_bottom_nav.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/screens/notifications_screen.dart';

class TechnicianLayout extends StatefulWidget {
  const TechnicianLayout({super.key});

  @override
  State<TechnicianLayout> createState() => _TechnicianLayoutState();
}

class _TechnicianLayoutState extends State<TechnicianLayout> {
  int _selectedIndex = 0;
  List<dynamic> _jobs = [];
  bool _isLoading = true;
  String? _error;
  Map<String, dynamic>? _stats;
  DateTime _selectedScheduleDate = DateTime.now();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _fetchJobs();
    });
  }

  Future<void> _fetchJobs() async {
    try {
      final results = await Future.wait([
        ApiService().getAssignedJobs(),
        ApiService().getTechnicianStats(),
      ]);
      
      final jobs = results[0] as List<dynamic>;
      final stats = results[1] as Map<String, dynamic>;
      
      if (mounted) {
        setState(() {
          _jobs = jobs;
          _stats = stats;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
        ErrorHandler.handleJobError(context, e);
      }
    }
  }



  @override
  Widget build(BuildContext context) {
    final userRole = context.watch<AuthProvider>().user?['role'];

    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: _selectedIndex == 1 ? null : const GlobalAppBar(),
      endDrawer: const GlobalDrawer(),
      body: Column(
        children: [
          Expanded(
            child: IndexedStack(
              index: _selectedIndex,
              children: [
                DashboardTab(
                  jobs: _jobs,
                  stats: _stats,
                  isLoading: _isLoading,
                  error: _error,
                  onSeeAll: () => setState(() => _selectedIndex = 1),
                  onNavigateToSchedule: () => setState(() => _selectedIndex = 2),
                  onRefresh: _fetchJobs,
                  userRole: userRole,
                ),
                JobsTab(
                  jobs: _jobs,
                  isLoading: _isLoading,
                  onRefresh: _fetchJobs,
                ),
                ScheduleTab(
                  jobs: _jobs,
                  isLoading: _isLoading,
                  selectedDate: _selectedScheduleDate,
                  onDateSelected: (date) {
                    setState(() {
                      _selectedScheduleDate = date;
                    });
                  },
                ),
                const NotificationsScreen(),
              ],
            ),
          ),
        ],
      ),
      extendBody: true,
      bottomNavigationBar: TechnicianBottomNavBar(
        selectedIndex: _selectedIndex,
        onItemSelected: (index) {
          setState(() {
            _selectedIndex = index;
          });
        },
      ),
    );
  }
}






