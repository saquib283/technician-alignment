import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';

class ManageJobTypesScreen extends StatefulWidget {
  const ManageJobTypesScreen({super.key});

  @override
  State<ManageJobTypesScreen> createState() => _ManageJobTypesScreenState();
}

class _ManageJobTypesScreenState extends State<ManageJobTypesScreen> {
  final ApiService _apiService = ApiService();
  List<dynamic> _jobTypes = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchJobTypes();
  }

  Future<void> _fetchJobTypes() async {
    setState(() => _isLoading = true);
    try {
      final types = await _apiService.getJobTypes();
      if (mounted) {
        setState(() {
          _jobTypes = types;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to load job types: $e');
      }
    }
  }

  void _showAddJobTypeDialog() {
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Add Job Category'),
          content: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextFormField(
                  decoration: const InputDecoration(labelText: 'Category Name', border: OutlineInputBorder()),
                  validator: (val) => val == null || val.isEmpty ? 'Required' : null,
                ),
                const SizedBox(height: 16),
                TextFormField(
                  decoration: const InputDecoration(labelText: 'Description', border: OutlineInputBorder()),
                  maxLines: 2,
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                if (formKey.currentState!.validate()) {
                  formKey.currentState!.save();
                  Navigator.pop(context);
                  // In a real app, call API to save
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('Job Category added successfully (Mock)')),
                  );
                  _fetchJobTypes(); // Refresh list
                }
              },
              child: const Text('Save'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Manage Job Types', style: TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _fetchJobTypes,
          ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _jobTypes.isEmpty
              ? const Center(child: Text('No job types configured.'))
              : ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _jobTypes.length,
                  itemBuilder: (context, index) {
                    final type = _jobTypes[index];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                      child: ListTile(
                        leading: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Theme.of(context).colorScheme.primaryContainer,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Icon(Icons.category, color: Theme.of(context).colorScheme.onPrimaryContainer),
                        ),
                        title: Text(type['name'] ?? 'Unknown Type', style: const TextStyle(fontWeight: FontWeight.bold)),
                        subtitle: Text(type['description'] ?? 'No description', maxLines: 2, overflow: TextOverflow.ellipsis),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            IconButton(
                              icon: const Icon(Icons.edit, size: 20),
                              onPressed: () {
                                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Edit coming soon')));
                              },
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
      floatingActionButton: FloatingActionButton(
        onPressed: _showAddJobTypeDialog,
        child: const Icon(Icons.add),
      ),
    );
  }
}
