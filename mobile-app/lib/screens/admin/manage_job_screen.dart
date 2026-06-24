import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/screens/job_details_screen.dart';

class ManageJobScreen extends StatefulWidget {
  final Map<String, dynamic> job;

  const ManageJobScreen({super.key, required this.job});

  @override
  State<ManageJobScreen> createState() => _ManageJobScreenState();
}

class _ManageJobScreenState extends State<ManageJobScreen> {
  final ApiService _apiService = ApiService();
  late Map<String, dynamic> _job;
  bool _isLoadingTechs = true;
  bool _isSubmitting = false;
  List<dynamic> _technicians = [];

  // Edit states
  String? _selectedTechId;
  String? _selectedPriority;
  DateTime? _startDate;
  TimeOfDay? _startTime;
  DateTime? _endDate;
  TimeOfDay? _endTime;
  final _descController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _job = widget.job;
    _descController.text = _job['description'] ?? '';
    _selectedTechId = _job['technicianId']?.toString();
    _selectedPriority = _job['priority']?.toString();

    final start = _job['scheduledStart'];
    if (start != null) {
      _startDate = DateTime.tryParse(start.toString());
      if (_startDate != null) {
        _startTime = TimeOfDay.fromDateTime(_startDate!);
      }
    }
    final end = _job['scheduledEnd'];
    if (end != null) {
      _endDate = DateTime.tryParse(end.toString());
      if (_endDate != null) {
        _endTime = TimeOfDay.fromDateTime(_endDate!);
      }
    }

    _fetchTechnicians();
  }

  @override
  void dispose() {
    _descController.dispose();
    super.dispose();
  }

  Future<void> _fetchTechnicians() async {
    if (!mounted) return;
    setState(() => _isLoadingTechs = true);

    DateTime? reqStart;
    DateTime? reqEnd;
    if (_startDate != null && _startTime != null) {
      reqStart = DateTime(_startDate!.year, _startDate!.month, _startDate!.day, _startTime!.hour, _startTime!.minute);
    }
    if (_endDate != null && _endTime != null) {
      reqEnd = DateTime(_endDate!.year, _endDate!.month, _endDate!.day, _endTime!.hour, _endTime!.minute);
    }

    try {
      final techs = await _apiService.getUsers(
        technicians: true,
        skillJobTypeId: _job['jobTypeId']?.toString(),
        scheduledStart: reqStart,
        scheduledEnd: reqEnd,
      );
      if (mounted) {
        setState(() {
          _technicians = techs;
          _isLoadingTechs = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoadingTechs = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to load technicians: $e');
      }
    }
  }

  Future<void> _selectDate(BuildContext context, bool isStart) async {
    final current = isStart ? _startDate : _endDate;
    final picked = await showDatePicker(
      context: context,
      initialDate: current ?? DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 30)),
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
      _fetchTechnicians();
    }
  }

  Future<void> _selectTime(BuildContext context, bool isStart) async {
    final current = isStart ? _startTime : _endTime;
    final picked = await showTimePicker(
      context: context,
      initialTime: current ?? const TimeOfDay(hour: 9, minute: 0),
    );
    if (picked != null) {
      setState(() {
        if (isStart) {
          _startTime = picked;
        } else {
          _endTime = picked;
        }
      });
      _fetchTechnicians();
    }
  }

  Future<void> _saveChanges() async {
    if (_startDate == null || _startTime == null || _endDate == null || _endTime == null) {
      ErrorHandler.showErrorSnackbar(context, 'Please specify start and end schedules');
      return;
    }

    final start = DateTime(
      _startDate!.year,
      _startDate!.month,
      _startDate!.day,
      _startTime!.hour,
      _startTime!.minute,
    );

    final end = DateTime(
      _endDate!.year,
      _endDate!.month,
      _endDate!.day,
      _endTime!.hour,
      _endTime!.minute,
    );

    if (end.isBefore(start)) {
      ErrorHandler.showErrorSnackbar(context, 'End schedule must be after start schedule');
      return;
    }

    setState(() => _isSubmitting = true);
    HapticFeedback.mediumImpact();

    try {
      await _apiService.reassignJob(
        _job['id'],
        technicianId: _selectedTechId,
        scheduledStart: start,
        scheduledEnd: end,
        priority: _selectedPriority,
        description: _descController.text.trim(),
      );
      if (mounted) {
        ErrorHandler.showSuccessToast(context, 'Job updated successfully!');
        Navigator.pop(context, true);
      }
    } catch (e) {
      setState(() => _isSubmitting = false);
      if (mounted) {
        ErrorHandler.showErrorSnackbar(context, 'Update failed: $e');
      }
    }
  }

  Future<void> _cancelJob() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text('Cancel Job?'),
          content: const Text('Are you sure you want to cancel this job? This action cannot be undone.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Back'),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Cancel Job'),
            ),
          ],
        );
      },
    );

    if (confirmed == true) {
      setState(() => _isSubmitting = true);
      HapticFeedback.heavyImpact();

      try {
        await _apiService.updateJobStatus(_job['id'], 'Cancelled');
        if (mounted) {
          ErrorHandler.showSuccessToast(context, 'Job Cancelled');
          Navigator.pop(context, true);
        }
      } catch (e) {
        setState(() => _isSubmitting = false);
        if (mounted) {
          ErrorHandler.showErrorSnackbar(context, 'Failed to cancel: $e');
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final outlet = _job['outlet'] ?? {};
    final jobType = _job['jobType'] ?? {};
    final state = _job['state']?.toString() ?? 'Created';

    final isTerminal = ['Completed', 'Cancelled'].contains(state);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Manage Job'),
      ),
      body: _isLoadingTechs || _isSubmitting
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(24.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Detail Summary Card
                  Card(
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    child: Padding(
                      padding: const EdgeInsets.all(20.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                'JOB DETAILS',
                                style: TextStyle(
                                  fontSize: 10,
                                  fontWeight: FontWeight.bold,
                                  color: colorScheme.primary,
                                  letterSpacing: 1,
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                decoration: BoxDecoration(
                                  color: colorScheme.secondaryContainer,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  state,
                                  style: TextStyle(
                                    color: colorScheme.onSecondaryContainer,
                                    fontSize: 10,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(
                            jobType['name'] ?? 'General Service',
                            style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Outlet: ${outlet['name'] ?? ""}',
                            style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Address: ${outlet['address'] ?? ""}, ${outlet['city'] ?? ""}',
                            style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 12),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(
                        backgroundColor: colorScheme.primaryContainer,
                        foregroundColor: colorScheme.onPrimaryContainer,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      icon: const Icon(Icons.assignment_ind_outlined),
                      label: const Text('View Full Job Details', style: TextStyle(fontWeight: FontWeight.bold)),
                      onPressed: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => JobDetailsScreen(job: _job)),
                        );
                      },
                    ),
                  ),
                  const SizedBox(height: 24),
                  if (isTerminal) ...[
                    Container(
                      padding: const EdgeInsets.all(16),
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: colorScheme.surfaceContainerHighest.withAlpha(120),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Center(
                        child: Text(
                          'This job is in a terminal state. Details cannot be edited.',
                          style: TextStyle(fontWeight: FontWeight.bold, fontStyle: FontStyle.italic),
                        ),
                      ),
                    ),
                  ] else ...[
                    // Edit Fields
                    const Text('Edit Description', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _descController,
                      maxLines: 2,
                      decoration: InputDecoration(
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                        filled: true,
                        fillColor: colorScheme.surface,
                      ),
                    ),

                    const SizedBox(height: 20),

                    // Priority
                    const Text('Priority', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedPriority,
                      decoration: InputDecoration(
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                        filled: true,
                        fillColor: colorScheme.surface,
                      ),
                      items: ['Urgent', 'High', 'Medium', 'Low'].map((p) {
                        return DropdownMenuItem(value: p, child: Text(p));
                      }).toList(),
                      onChanged: (val) {
                        setState(() => _selectedPriority = val);
                      },
                    ),

                    const SizedBox(height: 20),

                    // Reassign Tech
                    const Text('Reassign Technician', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    InkWell(
                      onTap: () => _showReassignBottomSheet(context, colorScheme),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                        decoration: BoxDecoration(
                          border: Border.all(color: Colors.grey.shade400),
                          borderRadius: BorderRadius.circular(12),
                          color: colorScheme.surface,
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(_getSelectedTechName() ?? 'Select Technician', style: const TextStyle(fontSize: 16)),
                            const Icon(Icons.arrow_drop_down),
                          ],
                        ),
                      ),
                    ),

                  const SizedBox(height: 20),

                  // Scheduled Times
                  const Text('Reschedule Start', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                          icon: const Icon(Icons.calendar_today, size: 16),
                          label: Text(_startDate == null ? 'Pick Date' : DateFormat('yyyy-MM-dd').format(_startDate!)),
                          onPressed: () => _selectDate(context, true),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                          icon: const Icon(Icons.access_time, size: 16),
                          label: Text(_startTime == null ? 'Pick Time' : _startTime!.format(context)),
                          onPressed: () => _selectTime(context, true),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),
                  const Text('Reschedule End', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                          icon: const Icon(Icons.calendar_today, size: 16),
                          label: Text(_endDate == null ? 'Pick Date' : DateFormat('yyyy-MM-dd').format(_endDate!)),
                          onPressed: () => _selectDate(context, false),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                          ),
                          icon: const Icon(Icons.access_time, size: 16),
                          label: Text(_endTime == null ? 'Pick Time' : _endTime!.format(context)),
                          onPressed: () => _selectTime(context, false),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 40),

                  // Action Buttons
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.red,
                            side: const BorderSide(color: Colors.red, width: 1.5),
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          onPressed: _cancelJob,
                          child: const Text('Cancel Job', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: colorScheme.primary,
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                          ),
                          onPressed: _saveChanges,
                          child: const Text('Save Changes', style: TextStyle(fontWeight: FontWeight.bold)),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
    );
  }

  String? _getSelectedTechName() {
    if (_selectedTechId == null) return null;
    try {
      return _technicians.firstWhere((t) => t['id']?.toString() == _selectedTechId)['name'];
    } catch (e) {
      return null;
    }
  }

  void _showReassignBottomSheet(BuildContext context, ColorScheme colorScheme) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return StatefulBuilder(
          builder: (context, setStateBottomSheet) {
            return DraggableScrollableSheet(
              initialChildSize: 0.7,
              maxChildSize: 0.9,
              minChildSize: 0.5,
              expand: false,
              builder: (context, scrollController) {
                return Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Reassign Technician', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                          IconButton(
                            icon: const Icon(Icons.close),
                            onPressed: () => Navigator.pop(context),
                          ),
                        ],
                      ),
                      const Text(
                        'Select a new internal technician for this job. Only technicians with matching skills are shown.',
                        style: TextStyle(fontSize: 13, color: Colors.grey),
                      ),
                      const SizedBox(height: 16),
                      if (_isLoadingTechs)
                        const Expanded(child: Center(child: CircularProgressIndicator()))
                      else if (_technicians.where((t) => t['id']?.toString() != _job['technicianId']?.toString()).isEmpty)
                        const Expanded(child: Center(child: Text('No other qualified technicians available.')))
                      else
                        Expanded(
                          child: ListView.builder(
                            controller: scrollController,
                            itemCount: _technicians.length,
                            itemBuilder: (context, index) {
                              final tech = _technicians[index];
                              if (tech['id']?.toString() == _job['technicianId']?.toString()) return const SizedBox.shrink();

                              final hasConflict = tech['hasConflict'] == true;
                              final isSelected = _selectedTechId == tech['id']?.toString();
                              final conflicts = tech['conflictDetails'] as List? ?? [];

                              return GestureDetector(
                                onTap: () {
                                  if (hasConflict) {
                                    ErrorHandler.showErrorSnackbar(context, 'Technician has a scheduling conflict during this time.');
                                    return;
                                  }
                                  setState(() {
                                    _selectedTechId = tech['id']?.toString();
                                  });
                                  Navigator.pop(context);
                                },
                                child: Container(
                                  margin: const EdgeInsets.only(bottom: 12),
                                  padding: const EdgeInsets.all(12),
                                  decoration: BoxDecoration(
                                    color: hasConflict 
                                        ? Colors.grey.shade100 
                                        : (isSelected ? colorScheme.primaryContainer : Colors.white),
                                    border: Border.all(
                                      color: isSelected ? colorScheme.primary : Colors.grey.shade300,
                                      width: isSelected ? 2 : 1,
                                    ),
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                        crossAxisAlignment: CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              CircleAvatar(
                                                backgroundColor: Colors.grey.shade200,
                                                child: Text(
                                                  tech['name']?.toString().substring(0, 2).toUpperCase() ?? '',
                                                  style: const TextStyle(color: Colors.black87),
                                                ),
                                              ),
                                              const SizedBox(width: 12),
                                              Column(
                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                children: [
                                                  Text(tech['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                                                  Row(
                                                    children: [
                                                      const Icon(Icons.star, size: 14, color: Colors.amber),
                                                      const SizedBox(width: 4),
                                                      Text(
                                                        (tech['avgRating'] ?? 0) > 0 ? tech['avgRating'].toString() : 'New',
                                                        style: const TextStyle(fontSize: 12, color: Colors.amber, fontWeight: FontWeight.bold),
                                                      ),
                                                    ],
                                                  ),
                                                ],
                                              ),
                                            ],
                                          ),
                                          Column(
                                            crossAxisAlignment: CrossAxisAlignment.end,
                                            children: [
                                              if (hasConflict)
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                  margin: const EdgeInsets.only(bottom: 4),
                                                  decoration: BoxDecoration(
                                                    color: Colors.red.shade50,
                                                    border: Border.all(color: Colors.red.shade200),
                                                    borderRadius: BorderRadius.circular(4),
                                                  ),
                                                  child: const Text('⚠️ CONFLICT', style: TextStyle(color: Colors.red, fontSize: 10, fontWeight: FontWeight.bold)),
                                                ),
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                decoration: BoxDecoration(
                                                  color: tech['active'] == true ? Colors.green.shade50 : Colors.red.shade50,
                                                  border: Border.all(color: tech['active'] == true ? Colors.green.shade200 : Colors.red.shade200),
                                                  borderRadius: BorderRadius.circular(4),
                                                ),
                                                child: Text(
                                                  tech['active'] == true ? 'AVAILABLE' : 'OFFLINE',
                                                  style: TextStyle(
                                                    color: tech['active'] == true ? Colors.green : Colors.red,
                                                    fontSize: 10,
                                                    fontWeight: FontWeight.bold,
                                                  ),
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                      if (hasConflict && conflicts.isNotEmpty) ...[
                                        const SizedBox(height: 12),
                                        Container(
                                          padding: const EdgeInsets.all(8),
                                          width: double.infinity,
                                          decoration: BoxDecoration(
                                            color: Colors.red.shade50.withAlpha(128),
                                            border: Border.all(color: Colors.red.shade100),
                                            borderRadius: BorderRadius.circular(8),
                                          ),
                                          child: Column(
                                            crossAxisAlignment: CrossAxisAlignment.start,
                                            children: [
                                              const Text('Overlap Schedule Conflicts:', style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold, fontSize: 12)),
                                              const SizedBox(height: 4),
                                              ...conflicts.map((c) {
                                                final start = DateTime.tryParse(c['scheduledStart']?.toString() ?? '')?.toLocal() ?? DateTime.now();
                                                final end = DateTime.tryParse(c['scheduledEnd']?.toString() ?? '')?.toLocal() ?? DateTime.now();
                                                final startStr = DateFormat('HH:mm').format(start);
                                                final endStr = DateFormat('HH:mm').format(end);
                                                return Text(
                                                  '• ${c['jobTypeName']} at ${c['outletName'] ?? 'Outlet'}: $startStr - $endStr',
                                                  style: TextStyle(color: Colors.grey.shade700, fontSize: 12),
                                                );
                                              }),
                                            ],
                                          ),
                                        ),
                                      ],
                                      const SizedBox(height: 12),
                                      Container(
                                        padding: const EdgeInsets.all(8),
                                        decoration: BoxDecoration(
                                          color: Colors.grey.shade50,
                                          border: Border.all(color: Colors.grey.shade200),
                                          borderRadius: BorderRadius.circular(8),
                                        ),
                                        child: Row(
                                          children: [
                                            Text('In Progress: ', style: TextStyle(color: Colors.grey.shade600, fontSize: 12)),
                                            Text('${tech['jobsInProgressToday'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                                            const SizedBox(width: 16),
                                            Text('Done (Wk): ', style: TextStyle(color: Colors.grey.shade600, fontSize: 12)),
                                            Text('${tech['completedThisWeek'] ?? 0}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                    ],
                  ),
                );
              },
            );
          },
        );
      },
    );
  }
}
