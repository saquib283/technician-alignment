import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class CreateJobScreen extends StatefulWidget {
  final Map<String, dynamic>? initialTicket;
  const CreateJobScreen({super.key, this.initialTicket});

  @override
  State<CreateJobScreen> createState() => _CreateJobScreenState();
}

class _CreateJobScreenState extends State<CreateJobScreen> {
  final ApiService _apiService = ApiService();
  final _formKey = GlobalKey<FormState>();

  // Form Fields State
  String? _selectedOutletId;
  String? _selectedJobTypeId;
  String _selectedPriority = 'Medium';
  bool _isExternal = false;
  String? _selectedTechId;
  DateTime? _startDate;
  TimeOfDay? _startTime;
  DateTime? _endDate;
  TimeOfDay? _endTime;
  int _currentStep = 0;
  final _descController = TextEditingController();

  // Loading states and data
  bool _isLoadingMetadata = true;
  bool _isSubmitting = false;
  List<dynamic> _outlets = [];
  List<dynamic> _jobTypes = [];
  List<dynamic> _technicians = [];
  Map<String, dynamic>? _selectedTicket;

  @override
  void initState() {
    super.initState();
    _selectedTicket = widget.initialTicket;
    if (widget.initialTicket != null) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        _onTicketSelected(widget.initialTicket);
      });
    }
    _fetchMetadata();
    
    // Set default schedule date: tomorrow 09:00 to 11:00
    _startDate = DateTime.now().add(const Duration(days: 1));
    _startTime = const TimeOfDay(hour: 9, minute: 0);
    _endDate = _startDate;
    _endTime = const TimeOfDay(hour: 11, minute: 0);
  }

  @override
  void dispose() {
    _descController.dispose();
    super.dispose();
  }

  Future<void> _fetchMetadata() async {
    try {
      final outlets = await _apiService.getOutlets();
      final jobTypes = await _apiService.getJobTypes();
      final techs = await _apiService.getUsers(technicians: true);

      if (mounted) {
        setState(() {
          _outlets = outlets;
          _jobTypes = jobTypes;
          _technicians = techs;
          _isLoadingMetadata = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoadingMetadata = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to load metadata: $e');
      }
    }
  }

  bool _doesTechMatchSkills(Map<String, dynamic> tech) {
    if (_selectedJobTypeId == null) return false;
    final skillsList = tech['skills'] as List? ?? [];
    return skillsList.any((s) => s['jobTypeId']?.toString() == _selectedJobTypeId);
  }

  void _onTicketSelected(Map<String, dynamic>? ticket) {
    setState(() {
      _selectedTicket = ticket;
      if (ticket != null) {
        // Auto-fill outlet
        String customerName = '';
        try {
          if (ticket['customer'] is Map) {
            customerName = ticket['customer']['full_name']?.toString().toLowerCase() ?? '';
          } else {
            customerName = ticket['customer_name']?.toString().toLowerCase() ?? '';
          }
        } catch (_) {}
        
        if (customerName.isNotEmpty) {
          try {
            final matchedOutlet = _outlets.firstWhere((o) => 
                o['name'].toString().toLowerCase() == customerName ||
                customerName.contains(o['name'].toString().toLowerCase()) ||
                o['name'].toString().toLowerCase().contains(customerName));
            _selectedOutletId = matchedOutlet['id']?.toString();
          } catch (_) {}
        }
        
        // Auto-fill job type
        String categoryName = '';
        try {
          if (ticket['product_category'] is Map) {
            categoryName = ticket['product_category']['title']?.toString().toLowerCase() ?? '';
          } else if (ticket['get_product_category'] is Map) {
            categoryName = ticket['get_product_category']['title']?.toString().toLowerCase() ?? '';
          } else if (ticket['category'] is String) {
            categoryName = ticket['category'].toString().toLowerCase();
          }
        } catch (_) {}
        if (categoryName.isNotEmpty) {
          try {
            final matchedType = _jobTypes.firstWhere((jt) => 
                jt['name'].toString().toLowerCase() == categoryName ||
                categoryName.contains(jt['name'].toString().toLowerCase()) ||
                jt['name'].toString().toLowerCase().contains(categoryName));
            _selectedJobTypeId = matchedType['id']?.toString();
          } catch (_) {}
        }

        // Auto-fill priority
        final priorityId = ticket['priority']?.toString();
        if (priorityId == '1') {
          _selectedPriority = 'High';
        } else if (priorityId == '2') {
          _selectedPriority = 'Medium';
        } else if (priorityId == '3') {
          _selectedPriority = 'Low';
        }
        
        // Description
        if (_descController.text.isEmpty) {
            _descController.text = ticket['title'] ?? '';
        }
      }
    });
  }

  Future<void> _selectDate(BuildContext context, bool isStart) async {
    final current = isStart ? _startDate : _endDate;
    final picked = await showDatePicker(
      context: context,
      initialDate: current ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 1)),
      lastDate: DateTime.now().add(const Duration(days: 90)),
    );
    if (picked != null) {
      setState(() {
        if (isStart) {
          _startDate = picked;
          if (_endDate == null || _endDate!.isBefore(picked)) {
            _endDate = picked;
          }
        } else {
          _endDate = picked;
        }
      });
    }
  }

  Future<void> _selectTime(BuildContext context, bool isStart) async {
    final current = isStart ? _startTime : _endTime;
    final picked = await showTimePicker(
      context: context,
      initialTime: current ?? TimeOfDay.now(),
    );
    if (picked != null) {
      setState(() {
        if (isStart) {
          _startTime = picked;
        } else {
          _endTime = picked;
        }
      });
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) {
      HapticFeedback.heavyImpact();
      return;
    }

    if (_selectedTicket == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('A valid ticket is required to create a job')),
      );
      return;
    }

    if (_startDate == null || _startTime == null || _endDate == null || _endTime == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please select schedule dates and times')),
      );
      return;
    }

    final scheduledStart = DateTime(
      _startDate!.year,
      _startDate!.month,
      _startDate!.day,
      _startTime!.hour,
      _startTime!.minute,
    );

    final scheduledEnd = DateTime(
      _endDate!.year,
      _endDate!.month,
      _endDate!.day,
      _endTime!.hour,
      _endTime!.minute,
    );

    if (scheduledEnd.isBefore(scheduledStart)) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('End schedule time must be after start time')),
      );
      return;
    }

    setState(() => _isSubmitting = true);
    HapticFeedback.mediumImpact();

    try {
      await _apiService.createJob(
        outletId: _selectedOutletId!,
        jobTypeId: _selectedJobTypeId!,
        description: _descController.text.trim(),
        priority: _selectedPriority,
        isExternal: _isExternal,
        technicianId: _isExternal ? null : _selectedTechId,
        scheduledStart: scheduledStart,
        scheduledEnd: scheduledEnd,
        externalTicketId: _selectedTicket?['id'],
        externalTicketNo: _selectedTicket?['ticket_no'],
        externalTicketData: _selectedTicket,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Job created and assigned successfully')),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isSubmitting = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to create job: $e');
      }
    }
  }

  Widget _buildStepIndicator(ColorScheme colorScheme) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
      decoration: BoxDecoration(
        color: colorScheme.surface,
        border: Border(bottom: BorderSide(color: colorScheme.outline.withValues(alpha: 0.1))),
      ),
      child: Row(
        children: [
          _buildStepIcon(0, AppLocalizations.of(context)!.stepDetails, Icons.description_rounded, colorScheme),
          _buildStepDivider(colorScheme, 0),
          _buildStepIcon(1, AppLocalizations.of(context)!.stepSchedule, Icons.calendar_today_rounded, colorScheme),
          _buildStepDivider(colorScheme, 1),
          _buildStepIcon(2, AppLocalizations.of(context)!.stepReview, Icons.send_rounded, colorScheme),
        ],
      ),
    );
  }

  Widget _buildStepIcon(int stepIndex, String title, IconData icon, ColorScheme colorScheme) {
    final isActive = _currentStep == stepIndex;
    final isPast = _currentStep > stepIndex;
    final color = isActive ? colorScheme.primary : (isPast ? colorScheme.primary : colorScheme.onSurface.withValues(alpha: 0.3));
    
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: isActive ? colorScheme.primary : (isPast ? colorScheme.primaryContainer : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5)),
            shape: BoxShape.circle,
            boxShadow: isActive ? [BoxShadow(color: colorScheme.primary.withValues(alpha: 0.3), blurRadius: 8, spreadRadius: 2)] : null,
          ),
          child: Icon(
            isPast ? Icons.check_rounded : icon,
            color: isActive ? colorScheme.onPrimary : (isPast ? colorScheme.primary : colorScheme.onSurface.withValues(alpha: 0.4)),
            size: 20,
          ),
        ),
        const SizedBox(height: 8),
        Text(
          title,
          style: TextStyle(
            fontSize: 12,
            fontWeight: isActive || isPast ? FontWeight.bold : FontWeight.w500,
            color: color,
          ),
        )
      ],
    );
  }

  Widget _buildStepDivider(ColorScheme colorScheme, int index) {
    final isPast = _currentStep > index;
    return Expanded(
      child: Container(
        height: 2,
        margin: const EdgeInsets.only(left: 8, right: 8, bottom: 20), // align with icon centers
        color: isPast ? colorScheme.primary : colorScheme.outline.withValues(alpha: 0.2),
      ),
    );
  }

  Widget _buildBottomNavigation(ColorScheme colorScheme) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
      decoration: BoxDecoration(
        color: colorScheme.surface,
        border: Border(top: BorderSide(color: colorScheme.outline.withValues(alpha: 0.1))),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: 0.05), blurRadius: 10, offset: const Offset(0, -5)),
        ],
      ),
      child: SafeArea(
        child: Row(
          children: [
            if (_currentStep > 0)
              Expanded(
                child: OutlinedButton(
                  onPressed: _isSubmitting ? null : () => setState(() => _currentStep--),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text(AppLocalizations.of(context)!.backButton),
                ),
              )
            else
              Expanded(
                child: OutlinedButton(
                  onPressed: () => Navigator.pop(context),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  child: Text(AppLocalizations.of(context)!.cancelButton),
                ),
              ),
            const SizedBox(width: 16),
            Expanded(
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : () {
                  if (_currentStep == 0) {
                    if (_formKey.currentState!.validate()) {
                      setState(() => _currentStep++);
                    }
                  } else if (_currentStep == 1) {
                    setState(() => _currentStep++);
                  } else {
                    _submit();
                  }
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: colorScheme.primary,
                  foregroundColor: colorScheme.onPrimary,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  elevation: 0,
                ),
                child: _isSubmitting && _currentStep == 2
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : Text(_currentStep == 2 ? AppLocalizations.of(context)!.dispatchJob : AppLocalizations.of(context)!.nextButton),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    final matchingTechs = _technicians.where((t) => _doesTechMatchSkills(t)).toList();
    final otherTechs = _technicians.where((t) => !_doesTechMatchSkills(t)).toList();
    final orderedTechs = [...matchingTechs, ...otherTechs];

    return Scaffold(
      backgroundColor: colorScheme.surface,
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.createNewJob, style: const TextStyle(fontWeight: FontWeight.bold)),
        elevation: 0,
        backgroundColor: colorScheme.surface,
        scrolledUnderElevation: 0,
      ),
      body: _isLoadingMetadata
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                _buildStepIndicator(colorScheme),
                Expanded(
                  child: Form(
                    key: _formKey,
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.all(24.0),
                      child: _buildCurrentStepContent(orderedTechs, colorScheme),
                    ),
                  ),
                ),
                _buildBottomNavigation(colorScheme),
              ],
            ),
    );
  }

  Widget _buildSummaryRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8.0),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 120, child: Text(label, style: const TextStyle(color: Colors.grey, fontSize: 14))),
          Expanded(child: Text(value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14))),
        ],
      ),
    );
  }

  Widget _buildCurrentStepContent(List<dynamic> orderedTechs, ColorScheme colorScheme) {
    if (_currentStep == 0) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(AppLocalizations.of(context)!.jobDetailsTitle, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          const SizedBox(height: 6),
          Text(AppLocalizations.of(context)!.jobDetailsSub, style: const TextStyle(color: Colors.grey, fontSize: 14)),
          const SizedBox(height: 24),
          
          if (_selectedTicket != null)
            Container(
              padding: const EdgeInsets.all(16),
              margin: const EdgeInsets.only(bottom: 24),
              decoration: BoxDecoration(
                color: colorScheme.primaryContainer.withValues(alpha: 0.3),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: colorScheme.primary.withValues(alpha: 0.3)),
              ),
              child: Row(
                children: [
                  Icon(Icons.confirmation_number_outlined, color: colorScheme.primary),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      '${AppLocalizations.of(context)!.linkedToTicket} ${_selectedTicket!['ticket_no']}',
                      style: TextStyle(color: colorScheme.primary, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
          
          DropdownButtonFormField<String>(
            isExpanded: true,
            decoration: InputDecoration(
              labelText: AppLocalizations.of(context)!.selectOutlet,
              prefixIcon: Icon(Icons.storefront_rounded, color: colorScheme.primary),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              filled: true,
              fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
            ),
            initialValue: _selectedOutletId,
            validator: (v) => v == null ? 'Please select an outlet' : null,
            items: _outlets.map<DropdownMenuItem<String>>((o) {
              return DropdownMenuItem<String>(
                value: o['id'].toString(),
                child: Text('${o['name']} (${o['code']})', maxLines: 1, overflow: TextOverflow.ellipsis),
              );
            }).toList(),
            onChanged: (val) => setState(() => _selectedOutletId = val),
          ),
          const SizedBox(height: 16),
          
          DropdownButtonFormField<String>(
            isExpanded: true,
            decoration: InputDecoration(
              labelText: AppLocalizations.of(context)!.jobTypeLabel,
              prefixIcon: Icon(Icons.build_rounded, color: colorScheme.primary),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              filled: true,
              fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
            ),
            initialValue: _selectedJobTypeId,
            validator: (v) => v == null ? 'Please select a job type' : null,
            items: _jobTypes.map<DropdownMenuItem<String>>((jt) {
              return DropdownMenuItem<String>(
                value: jt['id'].toString(),
                child: Text(jt['name'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis),
              );
            }).toList(),
            onChanged: (val) {
              setState(() {
                _selectedJobTypeId = val;
                _selectedTechId = null;
              });
            },
          ),
          const SizedBox(height: 16),
          
          DropdownButtonFormField<String>(
            isExpanded: true,
            decoration: InputDecoration(
              labelText: AppLocalizations.of(context)!.priorityFieldLabel,
              prefixIcon: Icon(Icons.priority_high_rounded, color: colorScheme.primary),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              filled: true,
              fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
            ),
            initialValue: _selectedPriority,
            items: ['Low', 'Medium', 'High', 'Urgent'].map<DropdownMenuItem<String>>((p) {
              return DropdownMenuItem<String>(
                value: p,
                child: Text(p),
              );
            }).toList(),
            onChanged: (val) {
              if (val != null) setState(() => _selectedPriority = val);
            },
          ),
          const SizedBox(height: 16),
          
          TextFormField(
            controller: _descController,
            maxLines: 4,
            decoration: InputDecoration(
              labelText: AppLocalizations.of(context)!.jobDescription,
              alignLabelWithHint: true,
              prefixIcon: Padding(
                padding: const EdgeInsets.only(bottom: 60.0),
                child: Icon(Icons.description_rounded, color: colorScheme.primary),
              ),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
              filled: true,
              fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
            ),
            validator: (v) => (v == null || v.isEmpty) ? 'Please enter a description' : null,
          ),
        ],
      );
    } else if (_currentStep == 1) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(AppLocalizations.of(context)!.scheduleTimes, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          const SizedBox(height: 6),
          Text(AppLocalizations.of(context)!.scheduleTimesSub, style: const TextStyle(color: Colors.grey, fontSize: 14)),
          const SizedBox(height: 24),
          
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.date_range_rounded, size: 18),
                  label: Text(_startDate == null ? AppLocalizations.of(context)!.startDate : DateFormat('MMM dd, yyyy').format(_startDate!)),
                  onPressed: () => _selectDate(context, true),
                  style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.access_time_rounded, size: 18),
                  label: Text(_startTime == null ? AppLocalizations.of(context)!.timeLabel : _startTime!.format(context)),
                  onPressed: () => _selectTime(context, true),
                  style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.date_range_rounded, size: 18),
                  label: Text(_endDate == null ? AppLocalizations.of(context)!.endDate : DateFormat('MMM dd, yyyy').format(_endDate!)),
                  onPressed: () => _selectDate(context, false),
                  style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.access_time_rounded, size: 18),
                  label: Text(_endTime == null ? AppLocalizations.of(context)!.timeLabel : _endTime!.format(context)),
                  onPressed: () => _selectTime(context, false),
                  style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                ),
              ),
            ],
          ),
          
          const SizedBox(height: 32),
          Text(AppLocalizations.of(context)!.executionTeam, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          const SizedBox(height: 6),
          Text(AppLocalizations.of(context)!.executionTeamSub, style: const TextStyle(color: Colors.grey, fontSize: 14)),
          const SizedBox(height: 24),
          
          Container(
            decoration: BoxDecoration(
              color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
            ),
            child: Material(
              color: Colors.transparent,
              child: SwitchListTile(
                title: Text(AppLocalizations.of(context)!.assignToExternalVendor, style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text(AppLocalizations.of(context)!.assignExternalSub, style: const TextStyle(fontSize: 12)),
                value: _isExternal,
                secondary: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: colorScheme.primaryContainer,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(Icons.assignment_ind_rounded, color: colorScheme.primary),
                ),
                onChanged: (val) {
                  setState(() {
                    _isExternal = val;
                    _selectedTechId = null;
                  });
                },
              ),
            ),
          ),
          if (!_isExternal) ...[
            const SizedBox(height: 24),
            DropdownButtonFormField<String>(
              isExpanded: true,
              decoration: InputDecoration(
                labelText: AppLocalizations.of(context)!.assignTechnicianOptional,
                prefixIcon: Icon(Icons.person_rounded, color: colorScheme.primary),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                filled: true,
                fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
              ),
              initialValue: _selectedTechId,
              items: orderedTechs.map<DropdownMenuItem<String>>((tech) {
                final matches = _doesTechMatchSkills(tech);
                return DropdownMenuItem<String>(
                  value: tech['id'].toString(),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(tech['name'].toString(), maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                      if (matches)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: Colors.green.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(4)),
                          child: Text(AppLocalizations.of(context)!.skillMatch, style: const TextStyle(fontSize: 10, color: Colors.green, fontWeight: FontWeight.bold)),
                        ),
                    ],
                  ),
                );
              }).toList(),
              onChanged: (val) => setState(() => _selectedTechId = val),
            ),
          ],
        ],
      );
    } else {
      // Step 2: Review & Submit
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(AppLocalizations.of(context)!.reviewConfiguration, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
          const SizedBox(height: 6),
          Text(AppLocalizations.of(context)!.reviewConfigSub, style: const TextStyle(color: Colors.grey, fontSize: 14)),
          const SizedBox(height: 24),
          
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
            ),
            child: Column(
              children: [
                _buildSummaryRow(AppLocalizations.of(context)!.outletLabel, _outlets.firstWhere((o) => o['id'].toString() == _selectedOutletId, orElse: () => {'name': '-'})['name']),
                const Divider(),
                _buildSummaryRow(AppLocalizations.of(context)!.jobTypeLabel, _jobTypes.firstWhere((jt) => jt['id'].toString() == _selectedJobTypeId, orElse: () => {'name': '-'})['name']),
                const Divider(),
                _buildSummaryRow(AppLocalizations.of(context)!.priorityFieldLabel, _selectedPriority),
                const Divider(),
                _buildSummaryRow(AppLocalizations.of(context)!.workflowLabel, _isExternal ? AppLocalizations.of(context)!.externalVendorQR : AppLocalizations.of(context)!.internalTechnician),
                if (!_isExternal && _selectedTechId != null) ...[
                  const Divider(),
                  _buildSummaryRow('Technician', _technicians.firstWhere((t) => t['id'].toString() == _selectedTechId, orElse: () => {'name': '-'})['name']),
                ]
              ],
            ),
          ),
          
          const SizedBox(height: 24),
          Text(AppLocalizations.of(context)!.jobDescription, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.4),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
            ),
            child: Text(_descController.text.isNotEmpty ? _descController.text : 'No description provided.', style: const TextStyle(fontSize: 14, height: 1.5)),
          ),
        ],
      );
    }
  }
}
