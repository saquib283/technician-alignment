import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/admin/user_management/technician_performance_screen.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class TeamAnalyticsTab extends StatefulWidget {
  const TeamAnalyticsTab({super.key});

  @override
  State<TeamAnalyticsTab> createState() => _TeamAnalyticsTabState();
}

class _TeamAnalyticsTabState extends State<TeamAnalyticsTab> {
  final ApiService _apiService = ApiService();
  List<dynamic> _technicians = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchTeam();
  }

  Future<void> _fetchTeam() async {
    setState(() => _isLoading = true);
    try {
      final techs = await _apiService.getUsers(role: 'technician', technicians: true);
      final internalTechs = techs.where((tech) => tech['role'] == 'internal_technician').toList();
      if (mounted) {
        setState(() {
          _technicians = internalTechs;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    return SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppLocalizations.of(context)!.teamAnalytics,
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 8),
          Text(
            AppLocalizations.of(context)!.trackPerformance,
            style: TextStyle(color: colorScheme.onSurfaceVariant),
          ),
          const SizedBox(height: 24),
          if (_technicians.isEmpty)
            const Center(
              child: Padding(
                padding: EdgeInsets.all(32.0),
                child: Text('No technicians found.'),
              ),
            )
          else
            ..._technicians.map((tech) => _buildTechCard(context, tech, colorScheme, isDark)),
        ],
      ),
    );
  }

  Widget _buildTechCard(BuildContext context, Map<String, dynamic> tech, ColorScheme colorScheme, bool isDark) {
    final isActive = tech['active'] ?? true;
    final name = tech['name'] ?? 'Unknown';
    final email = tech['email'] ?? '';
    final role = tech['role'] ?? 'Unknown';

    return Card(
      margin: const EdgeInsets.only(bottom: 16),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      elevation: isDark ? 0 : 2,
      color: isDark ? colorScheme.surfaceContainerHighest.withAlpha(50) : colorScheme.surface,
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => TechnicianPerformanceScreen(user: tech),
            ),
          );
        },
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Row(
                children: [
                  UserAvatar(
                    radius: 28,
                    photoUrl: tech['profilePhotoUrl'],
                    name: name,
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          name,
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            decoration: isActive ? null : TextDecoration.lineThrough,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          tech['employeeId'] ?? email,
                          style: TextStyle(fontSize: 13, color: colorScheme.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    decoration: BoxDecoration(
                      color: role.toString().contains('external') ? Colors.orange.withAlpha(30) : Colors.green.withAlpha(30),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Text(
                      role.toString().contains('external') ? AppLocalizations.of(context)!.externalLabel : AppLocalizations.of(context)!.internalLabel,
                      style: TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        color: role.toString().contains('external') ? Colors.orange : Colors.green,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  _buildStatColumn(AppLocalizations.of(context)!.jobsDone, '${tech['completedThisWeek'] ?? 0}', Icons.task_alt_rounded, colorScheme),
                  _buildStatColumn(AppLocalizations.of(context)!.ratingLabel, tech['avgRating'] != null ? (tech['avgRating'] as num).toStringAsFixed(1) : '0.0', Icons.star_rounded, colorScheme),
                  _buildStatColumn(AppLocalizations.of(context)!.inProgress, '${tech['jobsInProgressToday'] ?? 0}', Icons.sync_rounded, colorScheme),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatColumn(String label, String value, IconData icon, ColorScheme colorScheme) {
    return Column(
      children: [
        Icon(icon, size: 20, color: colorScheme.onSurfaceVariant),
        const SizedBox(height: 4),
        Text(
          value,
          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
        Text(
          label,
          style: TextStyle(fontSize: 11, color: colorScheme.onSurfaceVariant),
        ),
      ],
    );
  }
}
