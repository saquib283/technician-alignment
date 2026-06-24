import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import 'dart:io';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/providers/locale_provider.dart' as technician_locale_provider;
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/timesheet_screen.dart';
import 'package:technician_alignment/screens/face_enrollment_screen.dart';
import 'package:technician_alignment/services/face_verification_service.dart';
import '../widgets/biometric_lock.dart';
import '../widgets/user_avatar.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  File? _selectedImage;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    if (user != null) {
      _nameController.text = user['name'] ?? '';
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    final picker = ImagePicker();
    final pickedFile = await picker.pickImage(source: ImageSource.gallery);
    if (pickedFile != null) {
      setState(() {
        _selectedImage = File(pickedFile.path);
      });
    }
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
    });

    try {
      final apiService = ApiService();
      final response = await apiService.updateProfile(
        {'name': _nameController.text},
        imagePath: _selectedImage?.path,
      );

      if (mounted) {
        context.read<AuthProvider>().updateUserLocally(response['user']);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.profileUpdated)),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: AiTranslatedText(e.toString()), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  void _showChangePasswordDialog() {
    showDialog(
      context: context,
      builder: (context) => const ChangePasswordDialog(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    final userRole = user?['role'];
    final isAdminRole = userRole == 'admin' || userRole == 'sub_admin' || userRole == 'operations';
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    String rawUrl = user?['profilePhotoUrl'] ?? '';
    if (rawUrl.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      rawUrl = host + rawUrl;
    }
    final photoUrl = rawUrl.isNotEmpty ? rawUrl : null;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.updateProfile,
          style: TextStyle(fontWeight: FontWeight.bold, color: colorScheme.onSurface),
        ),
        backgroundColor: Colors.transparent,
        elevation: 0,
        iconTheme: IconThemeData(color: colorScheme.onSurface),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Cleaner Header
            Container(
              width: double.infinity,
              padding: const EdgeInsets.only(bottom: 24, top: 16),
              decoration: BoxDecoration(
                color: colorScheme.surface,
              ),
              child: Column(
                children: [
                  GestureDetector(
                    onTap: _pickImage,
                    child: Stack(
                      alignment: Alignment.bottomRight,
                      children: [
                        Container(
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: colorScheme.primary.withValues(alpha: 0.1), 
                              width: 4
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: colorScheme.shadow.withValues(alpha: 0.05),
                                blurRadius: 10,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: _selectedImage != null
                              ? CircleAvatar(
                                  radius: 56,
                                  backgroundImage: FileImage(_selectedImage!),
                                  child: _isLoading ? const CircularProgressIndicator() : null,
                                )
                              : UserAvatar(
                                  radius: 56,
                                  photoUrl: photoUrl,
                                  name: user?['name'] ?? 'Tech',
                                ),
                        ),
                        Container(
                          decoration: BoxDecoration(
                            color: colorScheme.primary,
                            shape: BoxShape.circle,
                            border: Border.all(color: colorScheme.surface, width: 3),
                          ),
                          padding: const EdgeInsets.all(8),
                          child: Icon(Icons.camera_alt_rounded, color: colorScheme.onPrimary, size: 20),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  AiTranslatedText(
                    user?['name'] ?? AppLocalizations.of(context)!.defaultTechnicianName,
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.bold,
                      color: colorScheme.onSurface,
                    ),
                  ),
                  const SizedBox(height: 4),
                  AiTranslatedText(
                    user?['email'] ?? 'technician@example.com',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            
            // Main Content
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(AppLocalizations.of(context)!.personalInformation,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text(AppLocalizations.of(context)!.defaultTechnicianName,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      controller: _nameController,
                      decoration: InputDecoration(
                        hintText: AppLocalizations.of(context)!.defaultTechnicianName,
                        prefixIcon: Icon(Icons.person_outline_rounded, color: colorScheme.primary),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(16),
                          borderSide: BorderSide.none,
                        ),
                        filled: true,
                        fillColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                      ),
                      validator: (value) {
                        if (value == null || value.trim().isEmpty) {
                          return AppLocalizations.of(context)!.nameEmptyError;
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 20),
                    Text(AppLocalizations.of(context)!.email,
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: colorScheme.onSurfaceVariant,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    TextFormField(
                      initialValue: user?['email'] ?? '',
                      enabled: false,
                      decoration: InputDecoration(
                        hintText: 'Email',
                        prefixIcon: Icon(Icons.email_outlined, color: colorScheme.onSurfaceVariant),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(16),
                          borderSide: BorderSide.none,
                        ),
                        filled: true,
                        fillColor: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.1) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.2),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                      ),
                    ),
                    const SizedBox(height: 32),
                    
                    // Action Buttons
                    SizedBox(
                      width: double.infinity,
                      height: 56,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          elevation: 0,
                        ),
                        onPressed: _isLoading ? null : _saveProfile,
                        child: _isLoading
                            ? const SizedBox(height: 24, width: 24, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                            : Text(AppLocalizations.of(context)!.saveChanges,
                                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                              ),
                      ),
                    ),
                    const SizedBox(height: 32),
                    
                    Text(AppLocalizations.of(context)!.preferences,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Material(
                      color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                      borderRadius: BorderRadius.circular(20),
                      clipBehavior: Clip.antiAlias,
                      child: ListTile(
                        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                        leading: Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.blue.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.language, color: Colors.blue),
                        ),
                        title: Text(AppLocalizations.of(context)!.language, style: TextStyle(fontWeight: FontWeight.w600)),
                        trailing: Consumer<technician_locale_provider.LocaleProvider>(
                          builder: (context, localeProvider, _) {
                            return DropdownButton<String>(
                              value: localeProvider.locale?.languageCode ?? 'en',
                              underline: const SizedBox(),
                              items: [
                                DropdownMenuItem(value: 'en', child: Text(AppLocalizations.of(context)!.english)),
                                DropdownMenuItem(value: 'hi', child: Text(AppLocalizations.of(context)!.langHindi)),
                                DropdownMenuItem(value: 'ur', child: Text(AppLocalizations.of(context)!.langUrdu)),
                              ],
                              onChanged: (String? newValue) {
                                if (newValue != null) {
                                  localeProvider.setLocale(Locale(newValue));
                                }
                              },
                            );
                          },
                        ),
                      ),
                    ),
                    const SizedBox(height: 32),

                    if (!isAdminRole) ...[
                      Text(AppLocalizations.of(context)!.activity,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: colorScheme.onSurface,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 20),
                      
                      Material(
                        color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                        borderRadius: BorderRadius.circular(20),
                        clipBehavior: Clip.antiAlias,
                        child: ListTile(
                          contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                          leading: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: colorScheme.primaryContainer,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Icon(Icons.access_time_filled, color: colorScheme.primary),
                          ),
                          title: Text(AppLocalizations.of(context)!.viewTimesheet, style: TextStyle(fontWeight: FontWeight.w600)),
                          subtitle: Text(AppLocalizations.of(context)!.reviewYourTrackedHours, style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant)),
                          trailing: const Icon(Icons.chevron_right, size: 20),
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(builder: (_) => const TimesheetScreen()),
                            );
                          },
                        ),
                      ),
                      const SizedBox(height: 32),
                    ],
                    
                    Text(AppLocalizations.of(context)!.security,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 20),
                    
                    // Security Card
                    Material(
                      color: isDark ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                      borderRadius: BorderRadius.circular(20),
                      clipBehavior: Clip.antiAlias,
                      child: Column(
                        children: [
                          ListTile(
                            contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                            leading: Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: colorScheme.primary.withValues(alpha: 0.1),
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: Icon(Icons.lock_outline_rounded, color: colorScheme.primary),
                            ),
                            title: Text(AppLocalizations.of(context)!.changePassword,
                              style: const TextStyle(fontWeight: FontWeight.w600),
                            ),
                            trailing: Icon(Icons.chevron_right_rounded, color: colorScheme.onSurfaceVariant),
                            onTap: _showChangePasswordDialog,
                          ),
                          if (!isAdminRole) ...[
                            Divider(height: 1, indent: 64, color: colorScheme.outlineVariant.withValues(alpha: 0.5)),
                            Padding(
                              padding: EdgeInsets.symmetric(vertical: 4.0),
                              child: BiometricToggle(),
                            ),
                            Divider(height: 1, indent: 64, color: colorScheme.outlineVariant.withValues(alpha: 0.5)),
                            ListTile(
                              contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
                              leading: Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: Colors.teal.withValues(alpha: 0.1),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: const Icon(Icons.face_retouching_natural, color: Colors.teal),
                              ),
                              title: Text(AppLocalizations.of(context)!.faceIdForPunch, style: TextStyle(fontWeight: FontWeight.w600)),
                              subtitle: AiTranslatedText(
                                FaceVerificationService().hasEnrolledFace() ? 'Enrolled ✓' : 'Not enrolled',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: FaceVerificationService().hasEnrolledFace() ? Colors.green : colorScheme.onSurfaceVariant,
                                ),
                              ),
                              trailing: TextButton(
                                onPressed: () async {
                                  final result = await Navigator.push(
                                    context,
                                    MaterialPageRoute(builder: (_) => const FaceEnrollmentScreen()),
                                  );
                                  if (result == true && context.mounted) {
                                    setState(() {});
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(content: Text(AppLocalizations.of(context)!.faceReenrolledSuccessfully)),
                                    );
                                  }
                                },
                                child: AiTranslatedText(FaceVerificationService().hasEnrolledFace() ? 'Re-enroll' : 'Enroll'),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    
                    const SizedBox(height: 48),
                    
                    // Logout
                    Center(
                      child: TextButton.icon(
                        style: TextButton.styleFrom(
                          foregroundColor: colorScheme.error,
                          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          backgroundColor: colorScheme.errorContainer.withValues(alpha: 0.2),
                        ),
                        icon: const Icon(Icons.logout_rounded),
                        label: Text(AppLocalizations.of(context)!.logout,
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                        onPressed: () async {
                          final nav = Navigator.of(context);
                          final authProvider = context.read<AuthProvider>();
                          await authProvider.logout();
                          nav.pushReplacementNamed('/');
                        },
                      ),
                    ),
                    const SizedBox(height: 32),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class ChangePasswordDialog extends StatefulWidget {
  const ChangePasswordDialog({super.key});

  @override
  State<ChangePasswordDialog> createState() => _ChangePasswordDialogState();
}

class _ChangePasswordDialogState extends State<ChangePasswordDialog> {
  final _formKey = GlobalKey<FormState>();
  final _currentController = TextEditingController();
  final _newController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _isLoading = false;
  bool _obscureCurrent = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;

  @override
  void dispose() {
    _currentController.dispose();
    _newController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _changePassword() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _isLoading = true;
    });

    try {
      final apiService = ApiService();
      await apiService.changePassword(_currentController.text, _newController.text);
      if (mounted) {
        Navigator.of(context).pop();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(AppLocalizations.of(context)!.passwordUpdated)),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: AiTranslatedText(e.toString()), backgroundColor: Colors.red),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    InputDecoration customDecoration(String label, bool isObscured, VoidCallback toggle) {
      return InputDecoration(
        labelText: label,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide.none,
        ),
        filled: true,
        fillColor: isDark ? Colors.black26 : Colors.grey.shade100,
        suffixIcon: IconButton(
          icon: Icon(isObscured ? Icons.visibility : Icons.visibility_off, color: colorScheme.primary),
          onPressed: toggle,
        ),
      );
    }

    return AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      title: Row(
        children: [
          Icon(Icons.lock_outline, color: colorScheme.primary),
          const SizedBox(width: 8),
          Expanded(child: Text(AppLocalizations.of(context)!.changePassword)),
        ],
      ),
      content: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextFormField(
                controller: _currentController,
                obscureText: _obscureCurrent,
                decoration: customDecoration(AppLocalizations.of(context)!.currentPassword, _obscureCurrent, () => setState(() => _obscureCurrent = !_obscureCurrent)),
                validator: (val) => val == null || val.isEmpty ? 'Required' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _newController,
                obscureText: _obscureNew,
                decoration: customDecoration(AppLocalizations.of(context)!.newPassword, _obscureNew, () => setState(() => _obscureNew = !_obscureNew)),
                validator: (val) {
                  if (val == null || val.length < 6) return AppLocalizations.of(context)!.passwordLengthError;
                  return null;
                },
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _confirmController,
                obscureText: _obscureConfirm,
                decoration: customDecoration(AppLocalizations.of(context)!.confirmPassword, _obscureConfirm, () => setState(() => _obscureConfirm = !_obscureConfirm)),
                validator: (val) {
                  if (val != _newController.text) return AppLocalizations.of(context)!.passwordMismatch;
                  return null;
                },
              ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: AiTranslatedText(MaterialLocalizations.of(context).cancelButtonLabel),
        ),
        FilledButton(
          style: FilledButton.styleFrom(
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
          onPressed: _isLoading ? null : _changePassword,
          child: _isLoading 
              ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : Text(AppLocalizations.of(context)!.saveChanges),
        ),
      ],
    );
  }
}
