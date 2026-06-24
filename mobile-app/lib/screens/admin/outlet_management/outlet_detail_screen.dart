import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:technician_alignment/utils/error_handler.dart';

class OutletDetailScreen extends StatelessWidget {
  final Map<String, dynamic> outlet;

  const OutletDetailScreen({super.key, required this.outlet});

  Future<void> _makePhoneCall(BuildContext context, String phoneNumber) async {
    final Uri launchUri = Uri(
      scheme: 'tel',
      path: phoneNumber,
    );
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri);
    } else {
      if (context.mounted) ErrorHandler.showErrorSnackbar(context, 'Could not launch dialer');
    }
  }

  Future<void> _openMap(BuildContext context, String lat, String lng) async {
    final Uri launchUri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$lat,$lng');
    if (await canLaunchUrl(launchUri)) {
      await launchUrl(launchUri, mode: LaunchMode.externalApplication);
    } else {
      if (context.mounted) ErrorHandler.showErrorSnackbar(context, 'Could not open Maps');
    }
  }

  @override
  Widget build(BuildContext context) {
    final lat = outlet['lat']?.toString();
    final lng = (outlet['long'] ?? outlet['lng'])?.toString();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Outlet Details'),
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
              backgroundColor: Colors.orange.withAlpha(40),
              foregroundColor: Colors.orange,
              child: const Icon(Icons.storefront, size: 50),
            ),
            const SizedBox(height: 16),
            Text(
              outlet['name'] ?? 'Unknown Outlet',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 32),

            // Location Info Card
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.location_on_outlined),
                    title: const Text('Address'),
                    subtitle: Text(outlet['address'] ?? 'No address provided'),
                  ),
                  if (lat != null && lng != null) ...[
                    const Divider(height: 1),
                    ListTile(
                      leading: const Icon(Icons.map_outlined),
                      title: const Text('Coordinates'),
                      subtitle: Text('$lat, $lng'),
                      trailing: IconButton(
                        icon: const Icon(Icons.directions),
                        onPressed: () => _openMap(context, lat, lng),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Contact Info
            if (outlet['phone'] != null || outlet['email'] != null)
              Card(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                child: Column(
                  children: [
                    if (outlet['phone'] != null)
                      ListTile(
                        leading: const Icon(Icons.phone_outlined),
                        title: const Text('Phone'),
                        subtitle: Text(outlet['phone']),
                        trailing: IconButton(
                          icon: const Icon(Icons.call),
                          onPressed: () => _makePhoneCall(context, outlet['phone']),
                        ),
                      ),
                    if (outlet['phone'] != null && outlet['email'] != null)
                      const Divider(height: 1),
                    if (outlet['email'] != null)
                      ListTile(
                        leading: const Icon(Icons.email_outlined),
                        title: const Text('Email'),
                        subtitle: Text(outlet['email']),
                      ),
                  ],
                ),
              ),

            const SizedBox(height: 32),

            // Service History Placeholder
            Text(
              'Service History & Active Jobs',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: const Padding(
                padding: EdgeInsets.all(24.0),
                child: Center(
                  child: Column(
                    children: [
                      Icon(Icons.history, size: 48, color: Colors.grey),
                      SizedBox(height: 16),
                      Text(
                        'Full job history loading...',
                        style: TextStyle(color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
