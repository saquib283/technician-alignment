import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class AssignExternalScreen extends StatefulWidget {
  const AssignExternalScreen({super.key});

  @override
  State<AssignExternalScreen> createState() => _AssignExternalScreenState();
}

class _AssignExternalScreenState extends State<AssignExternalScreen> {
  final _formKey = GlobalKey<FormState>();
  String _description = '';
  String? _selectedJobTypeId;
  bool _isLoading = false;
  String? _qrData;
  List<dynamic> _jobTypes = [];
  bool _isLoadingJobTypes = true;

  @override
  void initState() {
    super.initState();
    _fetchJobTypes();
  }

  Future<void> _fetchJobTypes() async {
    try {
      final types = await ApiService().getJobTypes();
      if (mounted) {
        setState(() {
          _jobTypes = types;
          _isLoadingJobTypes = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoadingJobTypes = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Failed to load job types: $e')));
      }
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedJobTypeId == null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.pleaseSelectCategory)));
      return;
    }

    _formKey.currentState!.save();
    setState(() => _isLoading = true);

    try {
      final result = await ApiService().createExternalJob(
        jobTypeId: _selectedJobTypeId!,
        description: _description,
        priority: 'Medium',
      );

      if (mounted) {
        setState(() {
          _isLoading = false;
          _qrData = 'https://app.technicianalignment.com/onboard/${result['jobId']}'; // In a real app use dynamic link
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_qrData != null) {
      return Scaffold(
        appBar: AppBar(title: Text(AppLocalizations.of(context)!.vendorOnboarding)),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(32.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.check_circle, color: Colors.green, size: 64),
                const SizedBox(height: 24),
                Text(AppLocalizations.of(context)!.jobCreatedSuccessfully, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.bold)),
                const SizedBox(height: 16),
                Text(AppLocalizations.of(context)!.qrCodeInstruction, textAlign: TextAlign.center),
                const SizedBox(height: 48),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),
                  child: QrImageView(
                    data: _qrData!,
                    version: QrVersions.auto,
                    size: 200.0,
                  ),
                ),
                const SizedBox(height: 48),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () => Navigator.of(context).pop(true),
                    child: Text(AppLocalizations.of(context)!.done),
                  ),
                )
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text(AppLocalizations.of(context)!.assignExternalVendor)),
      body: _isLoadingJobTypes
          ? const Center(child: CircularProgressIndicator())
          : Form(
              key: _formKey,
              child: ListView(
                padding: const EdgeInsets.all(24),
                children: [
                  Text(AppLocalizations.of(context)!.assignVendorInstruction, style: const TextStyle(color: Colors.grey)),
                  const SizedBox(height: 32),
                  DropdownButtonFormField<String>(
                    decoration: InputDecoration(
                      labelText: AppLocalizations.of(context)!.jobCategory,
                      border: const OutlineInputBorder(),
                    ),
                    items: _jobTypes.map<DropdownMenuItem<String>>((type) {
                      return DropdownMenuItem<String>(
                        value: type['id'],
                        child: Text(type['name']),
                      );
                    }).toList(),
                    onChanged: (val) => setState(() => _selectedJobTypeId = val),
                    validator: (val) => val == null ? 'Required' : null,
                  ),
                  const SizedBox(height: 24),
                  TextFormField(
                    decoration: InputDecoration(
                      labelText: AppLocalizations.of(context)!.taskDescription,
                      border: const OutlineInputBorder(),
                      alignLabelWithHint: true,
                    ),
                    maxLines: 4,
                    validator: (val) => val == null || val.isEmpty ? 'Required' : null,
                    onSaved: (val) => _description = val!,
                  ),
                  const SizedBox(height: 48),
                  SizedBox(
                    height: 56,
                    child: FilledButton.icon(
                      onPressed: _isLoading ? null : _submit,
                      icon: _isLoading ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) : const Icon(Icons.qr_code),
                      label: Text(_isLoading ? 'Creating...' : 'Generate Onboarding QR'),
                    ),
                  )
                ],
              ),
            ),
    );
  }
}
