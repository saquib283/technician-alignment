import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';

class OnboardUserScreen extends StatefulWidget {
  const OnboardUserScreen({super.key});

  @override
  State<OnboardUserScreen> createState() => _OnboardUserScreenState();
}

class _OnboardUserScreenState extends State<OnboardUserScreen> {
  final ApiService _apiService = ApiService();
  final _formKey = GlobalKey<FormState>();

  // Core fields
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  String _selectedRole = 'internal_technician';

  // Role-specific fields
  final _empIdController = TextEditingController();
  final _latController = TextEditingController(text: '28.6139');
  final _lngController = TextEditingController(text: '77.2090');
  
  String? _selectedOutletId;

  // Multi-select lists fetched from API
  List<dynamic> _allJobTypes = [];
  List<dynamic> _allOutlets = [];
  final List<String> _selectedSkillIds = [];
  final List<String> _selectedScopedOutletIds = [];

  bool _isLoadingData = true;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _fetchOnboardingMetadata();
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _empIdController.dispose();
    _latController.dispose();
    _lngController.dispose();
    super.dispose();
  }

  Future<void> _fetchOnboardingMetadata() async {
    try {
      final jobTypes = await _apiService.getJobTypes();
      final outlets = await _apiService.getOutlets();
      if (mounted) {
        setState(() {
          _allJobTypes = jobTypes;
          _allOutlets = outlets;
          _isLoadingData = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoadingData = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to load onboarding metadata: $e');
      }
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) {
      HapticFeedback.heavyImpact();
      return;
    }

    setState(() => _isSubmitting = true);
    HapticFeedback.mediumImpact();

    try {
      final double? lat = double.tryParse(_latController.text.trim());
      final double? lng = double.tryParse(_lngController.text.trim());

      await _apiService.createUser(
        name: _nameController.text.trim(),
        email: _emailController.text.trim(),
        phone: _phoneController.text.trim(),
        password: _passwordController.text.trim(),
        role: _selectedRole,
        outletId: _selectedRole == 'outlet' ? _selectedOutletId : null,
        employeeId: _selectedRole == 'internal_technician' ? _empIdController.text.trim() : null,
        homeBaseLat: _selectedRole == 'internal_technician' ? lat : null,
        homeBaseLong: _selectedRole == 'internal_technician' ? lng : null,
        skillIds: _selectedRole == 'internal_technician' ? _selectedSkillIds : null,
        scopedOutletIds: _selectedRole == 'sub_admin' ? _selectedScopedOutletIds : null,
      );

      if (mounted) {
        ErrorHandler.showSuccessToast(context, 'User onboarded successfully!');
        Navigator.pop(context);
      }
    } catch (e) {
      setState(() => _isSubmitting = false);
      if (mounted) {
        ErrorHandler.showErrorSnackbar(context, 'Registration failed: $e');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Onboard New User'),
      ),
      body: _isLoadingData || _isSubmitting
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(24.0),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Core Form Fields
                    TextFormField(
                      controller: _nameController,
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'Name is required' : null,
                      decoration: const InputDecoration(
                        labelText: 'Full Name',
                        prefixIcon: Icon(Icons.person),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _emailController,
                      keyboardType: TextInputType.emailAddress,
                      validator: (v) {
                        if (v == null || v.trim().isEmpty) return 'Email is required';
                        if (!v.contains('@')) return 'Enter a valid email';
                        return null;
                      },
                      decoration: const InputDecoration(
                        labelText: 'Email Address',
                        prefixIcon: Icon(Icons.email),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _phoneController,
                      keyboardType: TextInputType.phone,
                      validator: (v) => (v == null || v.trim().isEmpty) ? 'Phone number is required' : null,
                      decoration: const InputDecoration(
                        labelText: 'Phone Number',
                        prefixIcon: Icon(Icons.phone),
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _passwordController,
                      obscureText: true,
                      validator: (v) => (v == null || v.length < 6) ? 'Password must be at least 6 characters' : null,
                      decoration: const InputDecoration(
                        labelText: 'Password',
                        prefixIcon: Icon(Icons.lock),
                      ),
                    ),
                    const SizedBox(height: 20),

                    // Role Dropdown
                    const Text('Select User Role', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedRole,
                      decoration: const InputDecoration(),
                      items: const [
                        DropdownMenuItem(value: 'internal_technician', child: Text('Internal Technician')),
                        DropdownMenuItem(value: 'outlet', child: Text('Outlet Manager')),
                        DropdownMenuItem(value: 'operations', child: Text('Operations Officer')),
                        DropdownMenuItem(value: 'sub_admin', child: Text('Sub Administrator')),
                      ],
                      onChanged: (val) {
                        if (val != null) {
                          setState(() {
                            _selectedRole = val;
                          });
                        }
                      },
                    ),

                    const SizedBox(height: 28),

                    // Dynamic Role-Specific Fields
                    if (_selectedRole == 'internal_technician') ...[
                      const Text('Technician Details', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _empIdController,
                        validator: (v) => (v == null || v.trim().isEmpty) ? 'Employee ID is required' : null,
                        decoration: const InputDecoration(
                          labelText: 'Employee ID',
                          prefixIcon: Icon(Icons.badge),
                        ),
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _latController,
                              keyboardType: TextInputType.number,
                              validator: (v) => (v == null || double.tryParse(v) == null) ? 'Invalid Lat' : null,
                              decoration: const InputDecoration(
                                labelText: 'Home Base Lat',
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: TextFormField(
                              controller: _lngController,
                              keyboardType: TextInputType.number,
                              validator: (v) => (v == null || double.tryParse(v) == null) ? 'Invalid Lng' : null,
                              decoration: const InputDecoration(
                                labelText: 'Home Base Lng',
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      const Text('Skills / Associated Job Types', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Material(
                        color: colorScheme.surfaceContainerHighest.withAlpha(80),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        clipBehavior: Clip.antiAlias,
                        child: ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _allJobTypes.length,
                          itemBuilder: (context, index) {
                            final jt = _allJobTypes[index];
                            final isSel = _selectedSkillIds.contains(jt['id']);
                            return CheckboxListTile(
                              title: Text(jt['name'] ?? ''),
                              value: isSel,
                              onChanged: (bool? checked) {
                                setState(() {
                                  if (checked == true) {
                                    _selectedSkillIds.add(jt['id']);
                                  } else {
                                    _selectedSkillIds.remove(jt['id']);
                                  }
                                });
                              },
                            );
                          },
                        ),
                      ),
                    ],

                    if (_selectedRole == 'outlet') ...[
                      const Text('Select Outlet Assignment', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        initialValue: _selectedOutletId,
                        hint: const Text('Choose outlet...'),
                        validator: (v) => (v == null) ? 'Outlet association is required' : null,
                        decoration: const InputDecoration(),
                        items: _allOutlets.map((outlet) {
                          return DropdownMenuItem<String>(
                            value: outlet['id']?.toString(),
                            child: Text(outlet['name'] ?? ''),
                          );
                        }).toList(),
                        onChanged: (val) {
                          setState(() {
                            _selectedOutletId = val;
                          });
                        },
                      ),
                    ],

                    if (_selectedRole == 'sub_admin') ...[
                      const Text('Managed Scoped Outlets', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 8),
                      Material(
                        color: colorScheme.surfaceContainerHighest.withAlpha(80),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        clipBehavior: Clip.antiAlias,
                        child: ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _allOutlets.length,
                          itemBuilder: (context, index) {
                            final outlet = _allOutlets[index];
                            final isSel = _selectedScopedOutletIds.contains(outlet['id']);
                            return CheckboxListTile(
                              title: Text(outlet['name'] ?? ''),
                              value: isSel,
                              onChanged: (bool? checked) {
                                setState(() {
                                  if (checked == true) {
                                    _selectedScopedOutletIds.add(outlet['id']);
                                  } else {
                                    _selectedScopedOutletIds.remove(outlet['id']);
                                  }
                                });
                              },
                            );
                          },
                        ),
                      ),
                    ],

                    const SizedBox(height: 40),

                    // Submit Button
                    SizedBox(
                      width: double.infinity,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: colorScheme.primary,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 18),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        ),
                        onPressed: _submit,
                        child: const Text('Onboard User', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
