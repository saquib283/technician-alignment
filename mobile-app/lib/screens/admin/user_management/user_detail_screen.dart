import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/screens/admin/user_management/technician_performance_screen.dart';

class UserDetailScreen extends StatefulWidget {
  final Map<String, dynamic> user;

  const UserDetailScreen({super.key, required this.user});

  @override
  State<UserDetailScreen> createState() => _UserDetailScreenState();
}

class _UserDetailScreenState extends State<UserDetailScreen> {
  late bool _isActive;

  @override
  void initState() {
    super.initState();
    _isActive = widget.user['isActive'] ?? true;
  }

  Future<void> _makePhoneCall(String phoneNumber) async {
    final Uri launchUri = Uri(
      scheme: 'tel',
      path: phoneNumber,
    );
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri);
    } else {
      if (mounted) ErrorHandler.showErrorSnackbar(context, 'Could not launch dialer');
    }
  }

  Future<void> _sendEmail(String email) async {
    final Uri launchUri = Uri(
      scheme: 'mailto',
      path: email,
    );
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri);
    } else {
      if (mounted) ErrorHandler.showErrorSnackbar(context, 'Could not launch email client');
    }
  }

  Future<void> _toggleAccountStatus() async {
    // In a real implementation, call ApiService to suspend/activate
    // e.g. await ApiService().updateUserStatus(widget.user['id'], !_isActive);
    setState(() {
      _isActive = !_isActive;
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('Account ${_isActive ? 'activated' : 'suspended'} successfully')),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final role = widget.user['role'] ?? 'Unknown';

    return Scaffold(
      appBar: AppBar(
        title: const Text('User Details'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Edit feature coming soon')));
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Profile Header
            CircleAvatar(
              radius: 50,
              backgroundColor: colorScheme.primaryContainer,
              child: Text(
                (widget.user['name'] ?? 'U').substring(0, 1).toUpperCase(),
                style: TextStyle(fontSize: 40, color: colorScheme.onPrimaryContainer),
              ),
            ),
            const SizedBox(height: 16),
            Text(
              widget.user['name'] ?? 'Unknown User',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                role.toUpperCase(),
                style: TextStyle(color: colorScheme.onPrimaryContainer, fontWeight: FontWeight.bold),
              ),
            ),
            const SizedBox(height: 32),

            // Contact Info Card
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.email_outlined),
                    title: const Text('Email'),
                    subtitle: Text(widget.user['email'] ?? 'No email provided'),
                    trailing: IconButton(
                      icon: const Icon(Icons.send),
                      onPressed: widget.user['email'] != null ? () => _sendEmail(widget.user['email']) : null,
                    ),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.phone_outlined),
                    title: const Text('Phone'),
                    subtitle: Text(widget.user['phone'] ?? 'No phone provided'),
                    trailing: IconButton(
                      icon: const Icon(Icons.call),
                      onPressed: widget.user['phone'] != null ? () => _makePhoneCall(widget.user['phone']) : null,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Additional Info
            if (role == 'outlet' && widget.user['outletId'] != null)
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                child: ListTile(
                  leading: const Icon(Icons.storefront),
                  title: const Text('Assigned Outlet ID'),
                  subtitle: Text(widget.user['outletId']),
                ),
              ),

            if (role == 'technician')
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                child: Column(
                  children: [
                    if (widget.user['employeeId'] != null)
                      ListTile(
                        leading: const Icon(Icons.badge_outlined),
                        title: const Text('Employee ID'),
                        subtitle: Text(widget.user['employeeId']),
                      ),
                    const Divider(height: 1),
                    const ListTile(
                      leading: Icon(Icons.build_outlined),
                      title: Text('Skills'),
                      subtitle: Text('General Service'), // Placeholder for actual skills
                    ),
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.analytics_outlined, color: Colors.blue),
                      title: const Text('Performance & Timesheet', style: TextStyle(color: Colors.blue, fontWeight: FontWeight.bold)),
                      trailing: const Icon(Icons.arrow_forward_ios, size: 16, color: Colors.blue),
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => TechnicianPerformanceScreen(user: widget.user)),
                        );
                      },
                    ),
                  ],
                ),
              ),

            const SizedBox(height: 32),

            // Admin Controls
            Text(
              'Admin Controls',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Column(
                children: [
                  SwitchListTile(
                    title: const Text('Account Active'),
                    subtitle: Text(_isActive ? 'User can log in and receive jobs' : 'User is suspended'),
                    value: _isActive,
                    onChanged: (val) => _toggleAccountStatus(),
                    activeThumbColor: Colors.green,
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.lock_reset, color: Colors.orange),
                    title: const Text('Reset Password', style: TextStyle(color: Colors.orange)),
                    onTap: () {
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Password reset email sent (Mock)')));
                    },
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
