import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class RequestRegularisationScreen extends StatefulWidget {
  const RequestRegularisationScreen({super.key});

  @override
  State<RequestRegularisationScreen> createState() => _RequestRegularisationScreenState();
}

class _RequestRegularisationScreenState extends State<RequestRegularisationScreen> {
  final _formKey = GlobalKey<FormState>();
  DateTime? _selectedDate;
  TimeOfDay? _punchInTime;
  TimeOfDay? _punchOutTime;
  final TextEditingController _reasonController = TextEditingController();
  bool _isLoading = false;

  Future<void> _selectDate(BuildContext context) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime.now().subtract(const Duration(days: 60)),
      lastDate: DateTime.now(),
    );
    if (picked != null) {
      setState(() => _selectedDate = picked);
    }
  }

  Future<void> _selectTime(BuildContext context, bool isPunchIn) async {
    final picked = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 9, minute: 0),
    );
    if (picked != null) {
      setState(() {
        if (isPunchIn) {
          _punchInTime = picked;
        } else {
          _punchOutTime = picked;
        }
      });
    }
  }

  Future<void> _submit() async {
    if (_formKey.currentState!.validate() && _selectedDate != null) {
      setState(() => _isLoading = true);
      try {
        DateTime? reqIn;
        DateTime? reqOut;
        if (_punchInTime != null) {
          reqIn = DateTime(_selectedDate!.year, _selectedDate!.month, _selectedDate!.day, _punchInTime!.hour, _punchInTime!.minute);
        }
        if (_punchOutTime != null) {
          reqOut = DateTime(_selectedDate!.year, _selectedDate!.month, _selectedDate!.day, _punchOutTime!.hour, _punchOutTime!.minute);
        }

        await ApiService().requestRegularisation(
          date: _selectedDate!,
          requestedPunchInAt: reqIn,
          requestedPunchOutAt: reqOut,
          reason: _reasonController.text,
        );

        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Regularisation requested successfully')));
          Navigator.pop(context);
        }
      } catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
        }
      } finally {
        if (mounted) setState(() => _isLoading = false);
      }
    } else if (_selectedDate == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Please select a date')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const AiTranslatedText('Request Regularisation'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              InkWell(
                onTap: () => _selectDate(context),
                child: InputDecorator(
                  decoration: const InputDecoration(
                    labelText: 'Date to Regularise',
                    border: OutlineInputBorder(),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(_selectedDate != null ? DateFormat('MMM d, yyyy').format(_selectedDate!) : 'Select Date'),
                      const Icon(Icons.calendar_today),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: InkWell(
                      onTap: () => _selectTime(context, true),
                      child: InputDecorator(
                        decoration: const InputDecoration(
                          labelText: 'Punch In Time',
                          border: OutlineInputBorder(),
                        ),
                        child: Text(_punchInTime != null ? _punchInTime!.format(context) : 'Not selected'),
                      ),
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: InkWell(
                      onTap: () => _selectTime(context, false),
                      child: InputDecorator(
                        decoration: const InputDecoration(
                          labelText: 'Punch Out Time',
                          border: OutlineInputBorder(),
                        ),
                        child: Text(_punchOutTime != null ? _punchOutTime!.format(context) : 'Not selected'),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _reasonController,
                maxLines: 4,
                decoration: const InputDecoration(
                  labelText: 'Reason (e.g. Forgot to punch in)',
                  alignLabelWithHint: true,
                  border: OutlineInputBorder(),
                ),
                validator: (val) => val == null || val.isEmpty ? 'Please provide a reason' : null,
              ),
              const SizedBox(height: 32),
              FilledButton(
                onPressed: _isLoading ? null : _submit,
                style: FilledButton.styleFrom(minimumSize: const Size(double.infinity, 50)),
                child: _isLoading ? const CircularProgressIndicator() : const AiTranslatedText('Submit Request'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
