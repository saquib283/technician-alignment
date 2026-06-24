import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'outlet_detail_screen.dart';

class OutletListScreen extends StatefulWidget {
  const OutletListScreen({super.key});

  @override
  State<OutletListScreen> createState() => _OutletListScreenState();
}

class _OutletListScreenState extends State<OutletListScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _outlets = [];
  List<dynamic> _filteredOutlets = [];
  bool _isLoading = true;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _fetchOutlets();
  }

  Future<void> _fetchOutlets() async {
    setState(() => _isLoading = true);
    try {
      final outlets = await _apiService.getOutlets();
      if (mounted) {
        setState(() {
          _outlets = outlets;
          _filteredOutlets = outlets;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to fetch outlets: $e');
      }
    }
  }

  void _onSearchChanged(String val) {
    setState(() {
      _searchQuery = val.toLowerCase();
      _filteredOutlets = _outlets.where((outlet) {
        final name = (outlet['name'] ?? '').toString().toLowerCase();
        final address = (outlet['address'] ?? '').toString().toLowerCase();
        return name.contains(_searchQuery) || address.contains(_searchQuery);
      }).toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Outlet Directory', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              HapticFeedback.lightImpact();
              _fetchOutlets();
            },
          ),
        ],
      ),
      body: Column(
        children: [
          // Search Header
          Container(
            padding: const EdgeInsets.all(16),
            color: colorScheme.surface,
            child: TextField(
              onChanged: _onSearchChanged,
              decoration: InputDecoration(
                hintText: 'Search by outlet name or address...',
                prefixIcon: const Icon(Icons.search),
                filled: true,
                fillColor: colorScheme.surfaceContainerHighest.withAlpha(120),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
          ),

          // Outlet List
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _filteredOutlets.isEmpty
                    ? const Center(child: Text('No outlets found.'))
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _filteredOutlets.length,
                        itemBuilder: (context, index) {
                          final outlet = _filteredOutlets[index];
                          
                          return Card(
                            margin: const EdgeInsets.only(bottom: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                            child: ListTile(
                              contentPadding: const EdgeInsets.all(12),
                              leading: CircleAvatar(
                                backgroundColor: Colors.orange.withAlpha(30),
                                foregroundColor: Colors.orange,
                                child: const Icon(Icons.storefront),
                              ),
                              title: Text(
                                outlet['name'] ?? 'Unknown Outlet',
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                              subtitle: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const SizedBox(height: 4),
                                  Text(outlet['address'] ?? 'No address provided', maxLines: 2, overflow: TextOverflow.ellipsis),
                                  if (outlet['phone'] != null) ...[
                                    const SizedBox(height: 4),
                                    Text('Tel: ${outlet['phone']}', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                                  ]
                                ],
                              ),
                              trailing: IconButton(
                                icon: const Icon(Icons.chevron_right),
                                onPressed: () {
                                  Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (_) => OutletDetailScreen(outlet: outlet)),
                                  );
                                },
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
