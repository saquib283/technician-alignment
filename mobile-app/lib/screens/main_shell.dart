import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/widgets/global_drawer.dart';

import 'package:technician_alignment/screens/admin/admin_dashboard.dart';
import 'package:technician_alignment/screens/outlet/outlet_dashboard.dart';
import 'package:technician_alignment/screens/technician/technician_layout.dart';

class MainShell extends StatelessWidget {
  const MainShell({super.key});

  @override
  Widget build(BuildContext context) {
    final userRole = context.watch<AuthProvider>().user?['role'];
    final colorScheme = Theme.of(context).colorScheme;

    Widget body;
    
    // Select the appropriate dashboard component based on role
    if (userRole == 'outlet') {
      body = const OutletDashboard();
    } else if (userRole == 'admin' || userRole == 'sub_admin' || userRole == 'operations') {
      body = const AdminDashboard();
    } else {
      // Default to technician layout
      body = const TechnicianLayout();
    }

    return Scaffold(
      backgroundColor: colorScheme.surfaceContainer,
      endDrawer: const GlobalDrawer(),
      body: body,
      // The individual dashboards now only return their specific content and bottom navigation
      // so they don't recreate the AppBar/Scaffold multiple times.
    );
  }
}
