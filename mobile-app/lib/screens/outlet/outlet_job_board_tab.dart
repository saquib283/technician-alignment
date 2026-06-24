import 'package:flutter/material.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/screens/outlet/outlet_job_detail_screen.dart';
import 'package:technician_alignment/utils/formatters.dart';

class OutletJobBoardTab extends StatefulWidget {
  final List<dynamic> jobs;
  final VoidCallback onRefresh;

  const OutletJobBoardTab({
    super.key,
    required this.jobs,
    required this.onRefresh,
  });

  @override
  State<OutletJobBoardTab> createState() => _OutletJobBoardTabState();
}

class _OutletJobBoardTabState extends State<OutletJobBoardTab>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 3, vsync: this);
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  List<dynamic> _filterJobs(List<String> states) {
    return widget.jobs.where((j) => states.contains(j['state'])).toList();
  }

  @override
  Widget build(BuildContext context) {
    final pendingJobs = _filterJobs(['Created', 'Assigned', 'Accepted', 'OnHold']);
    final activeJobs = _filterJobs([
      'EnRoute',
      'OnSite',
      'InProgress',
      'AwaitingConfirmation',
      'QRIssued',
      'Onboarded',
      'AwaitingRating',
    ]);
    final completedJobs = _filterJobs(['Completed', 'Cancelled']);

    return Column(
      children: [
        TabBar(
          controller: _tabController,
          labelColor: Theme.of(context).colorScheme.primary,
          unselectedLabelColor: Colors.grey,
          indicatorSize: TabBarIndicatorSize.label,
          tabs: [
            Tab(text: '${AppLocalizations.of(context)!.tabPending} (${pendingJobs.length})'),
            Tab(text: '${AppLocalizations.of(context)!.tabActive} (${activeJobs.length})'),
            Tab(text: '${AppLocalizations.of(context)!.tabCompleted} (${completedJobs.length})'),
          ],
        ),
        Expanded(
          child: TabBarView(
            controller: _tabController,
            children: [
              _buildJobList(pendingJobs, AppLocalizations.of(context)!.noPendingJobs),
              _buildJobList(activeJobs, AppLocalizations.of(context)!.noActiveJobs),
              _buildJobList(completedJobs, AppLocalizations.of(context)!.noCompletedJobs),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildJobList(List<dynamic> jobs, String emptyMessage) {
    if (jobs.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(32.0),
          child: Text(
            emptyMessage,
            style: const TextStyle(color: Colors.grey, fontSize: 15),
            textAlign: TextAlign.center,
          ),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: () async {
        widget.onRefresh();
        await Future.delayed(const Duration(milliseconds: 500));
      },
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: jobs.length,
        itemBuilder: (context, index) {
          final job = jobs[index];
          return _buildJobCard(context, job);
        },
      ),
    );
  }

  Widget _buildJobCard(BuildContext context, Map<String, dynamic> job) {
    final isExternal = job['isExternal'] == true;
    final state = job['state'] ?? 'Created';
    final priority = job['priority'] ?? 'Medium';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: Colors.grey.withAlpha(50)),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        leading: CircleAvatar(
          backgroundColor: isExternal
              ? Colors.orange.withAlpha(20)
              : Colors.blue.withAlpha(20),
          child: Icon(
            isExternal ? Icons.business_center_rounded : Icons.engineering_rounded,
            color: isExternal ? Colors.orange : Colors.blue,
          ),
        ),
        title: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Text(
                job['jobType']?['name'] ?? 'General Align',
                style: const TextStyle(fontWeight: FontWeight.bold),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(
                color: Formatters.getJobStateColor(state).withAlpha(20),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                Formatters.formatJobState(context, state),
                style: TextStyle(
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                  color: Formatters.getJobStateColor(state),
                ),
              ),
            ),
          ],
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 6),
            Text(
              job['description'] ?? '',
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 13),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  AppLocalizations.of(context)!.priorityLabel(priority),
                  style: const TextStyle(fontSize: 11, color: Colors.grey),
                ),
                if (isExternal)
                  Text(
                    AppLocalizations.of(context)!.externalLabel,
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      color: Colors.orange,
                    ),
                  )
                else
                  Text(
                    AppLocalizations.of(context)!.internalLabel,
                    style: const TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.bold,
                      color: Colors.blue,
                    ),
                  ),
              ],
            ),
          ],
        ),
        onTap: () async {
          await Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => OutletJobDetailScreen(job: job),
            ),
          );
          widget.onRefresh();
        },
      ),
    );
  }
}
