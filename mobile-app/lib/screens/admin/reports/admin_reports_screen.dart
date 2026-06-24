import 'package:flutter/material.dart';

class AdminReportsScreen extends StatelessWidget {
  const AdminReportsScreen({super.key});

  Widget _buildStatBar(String label, int value, int max, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
              Text('$value / $max', style: const TextStyle(fontWeight: FontWeight.bold)),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: max > 0 ? value / max : 0,
              backgroundColor: color.withAlpha(40),
              color: color,
              minHeight: 12,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Reports & Analytics', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // KPI Summary
            Text('Key Performance Indicators', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: Card(
                    color: colorScheme.primaryContainer,
                    child: Padding(
                      padding: const EdgeInsets.all(16.0),
                      child: Column(
                        children: [
                          Icon(Icons.check_circle_outline, color: colorScheme.onPrimaryContainer, size: 32),
                          const SizedBox(height: 8),
                          Text('94%', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold, color: colorScheme.onPrimaryContainer)),
                          Text('SLA Compliance', style: TextStyle(color: colorScheme.onPrimaryContainer, fontSize: 12)),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Card(
                    color: colorScheme.tertiaryContainer,
                    child: Padding(
                      padding: const EdgeInsets.all(16.0),
                      child: Column(
                        children: [
                          Icon(Icons.timer_outlined, color: colorScheme.onTertiaryContainer, size: 32),
                          const SizedBox(height: 8),
                          Text('2.4h', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold, color: colorScheme.onTertiaryContainer)),
                          Text('Avg. Resolve Time', style: TextStyle(color: colorScheme.onTertiaryContainer, fontSize: 12)),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 32),

            // Weekly Job Completion Rate (Mock Chart)
            Text('Weekly Completion Rates', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: Padding(
                padding: const EdgeInsets.all(20.0),
                child: Column(
                  children: [
                    _buildStatBar('Monday', 45, 50, Colors.blue),
                    _buildStatBar('Tuesday', 38, 40, Colors.green),
                    _buildStatBar('Wednesday', 52, 60, Colors.orange),
                    _buildStatBar('Thursday', 30, 30, Colors.purple),
                    _buildStatBar('Friday', 12, 45, Colors.red),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 32),

            // Technician Efficiency
            Text('Top Performing Techs', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            Card(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              child: ListView(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                children: const [
                  ListTile(
                    leading: CircleAvatar(child: Text('J')),
                    title: Text('John Doe'),
                    subtitle: Text('42 Jobs Completed • 100% SLA'),
                    trailing: Icon(Icons.workspace_premium, color: Colors.amber),
                  ),
                  Divider(height: 1),
                  ListTile(
                    leading: CircleAvatar(child: Text('S')),
                    title: Text('Sarah Smith'),
                    subtitle: Text('38 Jobs Completed • 98% SLA'),
                  ),
                  Divider(height: 1),
                  ListTile(
                    leading: CircleAvatar(child: Text('M')),
                    title: Text('Mike Johnson'),
                    subtitle: Text('35 Jobs Completed • 95% SLA'),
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
