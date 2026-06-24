import 'package:flutter/material.dart';
import 'package:technician_alignment/screens/admin/attendance/attendance_overview_screen.dart';
import 'package:technician_alignment/screens/admin/attendance/pending_requests_tab.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class AdminAttendanceScreen extends StatelessWidget {
  const AdminAttendanceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const AiTranslatedText('Attendance & Leaves'),
          bottom: const TabBar(
            tabs: [
              Tab(text: 'Overview'),
              Tab(text: 'Pending Requests'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [
            AttendanceOverviewScreen(),
            PendingRequestsTab(),
          ],
        ),
      ),
    );
  }
}
