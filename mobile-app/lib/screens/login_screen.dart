import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:flutter/services.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/providers/locale_provider.dart';
import 'package:technician_alignment/screens/home_screen.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:local_auth/local_auth.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _obscurePassword = true;
  bool _canUseBiometrics = false;
  final LocalAuthentication _localAuth = LocalAuthentication();

  @override
  void initState() {
    super.initState();
    _checkBiometrics();
  }

  Future<void> _checkBiometrics() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final enabled = prefs.getBool('biometric_enabled') ?? false;
      if (enabled) {
        final hasToken = await const FlutterSecureStorage().containsKey(key: 'refresh_token');
        final canCheck = await _localAuth.canCheckBiometrics;
        final isSupported = await _localAuth.isDeviceSupported();
        if (hasToken && canCheck && isSupported) {
          setState(() {
            _canUseBiometrics = true;
          });
        }
      }
    } catch (_) {}
  }

  Future<void> _loginWithBiometrics() async {
    HapticFeedback.lightImpact();
    try {
      final authenticated = await _localAuth.authenticate(
        localizedReason: 'Authenticate to access Technician Alignment',
        biometricOnly: false,
        persistAcrossBackgrounding: true,
      );
      if (authenticated) {
        if (!mounted) return;
        final auth = context.read<AuthProvider>();
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Row(
              children: [
                SizedBox(
                  width: 16,
                  height: 16,
                  child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                ),
                SizedBox(width: 16),
                Text(AppLocalizations.of(context)!.signingIn),
              ],
            ),
            duration: Duration(seconds: 2),
          ),
        );

        final success = await auth.checkAuth();
        if (success) {
          if (!mounted) return;
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const HomeScreen()),
          );
        } else {
          if (!mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(AppLocalizations.of(context)!.biometricSessionExpiredPleaseEnterPassword)),
          );
        }
      }
    } catch (e) {
      debugPrint('Biometric login error: $e');
    }
  }

  void _showEnvSwitcher() {
    HapticFeedback.mediumImpact();
    final controller = TextEditingController(text: ApiService.baseUrl);

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: Text(AppLocalizations.of(context)!.apiServerSettings),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(AppLocalizations.of(context)!.enterCustomApiServerBaseUrlRestartsConnection, style: TextStyle(fontSize: 12)),
              SizedBox(height: 16),
              TextField(
                controller: controller,
                decoration: const InputDecoration(
                  labelText: 'Server Base URL',
                  border: OutlineInputBorder(),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(AppLocalizations.of(context)!.cancel),
            ),
            TextButton(
              onPressed: () async {
                await ApiService.setCustomBaseUrl(null);
                if (context.mounted) {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(AppLocalizations.of(context)!.serverUrlResetToDefault)),
                  );
                }
              },
              child: Text(AppLocalizations.of(context)!.resetDefault),
            ),
            ElevatedButton(
              onPressed: () async {
                final text = controller.text.trim();
                if (text.isNotEmpty) {
                  await ApiService.setCustomBaseUrl(text);
                  if (context.mounted) {
                    Navigator.pop(context);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: AiTranslatedText('Server URL set to: $text')),
                    );
                  }
                }
              },
              child: Text(AppLocalizations.of(context)!.save),
            ),
          ],
        );
      },
    );
  }

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _login() async {
    if (_formKey.currentState?.validate() ?? false) {
      HapticFeedback.lightImpact();
      final auth = context.read<AuthProvider>();
      
      final success = await auth.login(
        _emailController.text,
        _passwordController.text,
      );

      if (success) {
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const HomeScreen()),
        );
      } else {
        if (!mounted) return;
        ErrorHandler.handleAuthError(context, auth.error ?? 'Login failed');
      }
    } else {
      HapticFeedback.heavyImpact();
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      backgroundColor: colorScheme.surface,
      body: Stack(
        children: [
          // Background Glow 1
          Positioned(
            top: -100,
            left: -100,
            child: Container(
              width: 350,
              height: 350,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: colorScheme.primary.withValues(alpha: isDark ? 0.2 : 0.4),
              ),
            ).animate().fadeIn(duration: 1.seconds).scale(begin: const Offset(0.8, 0.8)),
          ),
          // Background Glow 2
          Positioned(
            bottom: -150,
            right: -100,
            child: Container(
              width: 400,
              height: 400,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: colorScheme.tertiary.withValues(alpha: isDark ? 0.2 : 0.3),
              ),
            ).animate().fadeIn(duration: 1200.ms).scale(begin: const Offset(0.8, 0.8)),
          ),
          
          // Main Foreground Blur to create the ambient light effect
          Positioned.fill(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 80, sigmaY: 80),
              child: SizedBox(),
            ),
          ),
          
          // Main UI Container
          SafeArea(
            child: Stack(
              children: [
                Positioned(
                  top: 16,
                  right: 16,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Language Switcher
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                        decoration: BoxDecoration(
                          color: colorScheme.surface.withValues(alpha: 0.8),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: context.watch<LocaleProvider>().locale?.languageCode ?? 'en',
                            icon: Icon(Icons.language_rounded, size: 20, color: colorScheme.primary),
                            dropdownColor: colorScheme.surface,
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                              color: colorScheme.onSurface,
                            ),
                            items: [
                              DropdownMenuItem(value: 'en', child: Text(AppLocalizations.of(context)!.en)),
                              DropdownMenuItem(value: 'hi', child: Text(AppLocalizations.of(context)!.hi)),
                              DropdownMenuItem(value: 'ur', child: Text(AppLocalizations.of(context)!.ur)),
                            ],
                            onChanged: (val) {
                              if (val != null) {
                                context.read<LocaleProvider>().setLocale(Locale(val));
                              }
                            },
                          ),
                        ),
                      ),
                      SizedBox(width: 8),
                      // Server Settings
                      Container(
                        decoration: BoxDecoration(
                          color: colorScheme.surface.withValues(alpha: 0.8),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
                        ),
                        child: IconButton(
                          icon: Icon(Icons.settings_ethernet, color: colorScheme.primary, size: 20),
                          onPressed: _showEnvSwitcher,
                          tooltip: 'Server Settings',
                        ),
                      ),
                    ],
                  ),
                ),
                Center(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(horizontal: 24.0),
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 450),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Header Logo & Title
                    Column(
                      children: [
                        GestureDetector(
                          onDoubleTap: _showEnvSwitcher,
                          child: Container(
                            padding: const EdgeInsets.all(24),
                            decoration: BoxDecoration(
                              color: colorScheme.primaryContainer.withValues(alpha: 0.6),
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: colorScheme.primary.withValues(alpha: 0.2),
                                width: 2,
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: colorScheme.primary.withValues(alpha: 0.2),
                                  blurRadius: 20,
                                  offset: const Offset(0, 10),
                                ),
                              ],
                            ),
                            child: Icon(
                              Icons.engineering_rounded,
                              size: 80,
                              color: colorScheme.primary,
                            ),
                          ),
                        ).animate(onPlay: (controller) => controller.repeat(reverse: true))
                         .moveY(begin: -8, end: 8, duration: 3.seconds, curve: Curves.easeInOut),
                      ],
                    ),
                    SizedBox(height: 48),

                    // Glassmorphic Login Card
                    ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
                        child: Container(
                          padding: const EdgeInsets.all(32),
                          decoration: BoxDecoration(
                            color: colorScheme.surface.withValues(alpha: isDark ? 0.3 : 0.7),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: colorScheme.onSurface.withValues(alpha: 0.1),
                              width: 1.5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.05),
                                blurRadius: 20,
                                offset: const Offset(0, 10),
                              ),
                            ],
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              Text(AppLocalizations.of(context)!.loginWelcome,
                                textAlign: TextAlign.center,
                                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                      fontWeight: FontWeight.bold,
                                      color: colorScheme.onSurface,
                                    ),
                              ),
                              SizedBox(height: 8),
                              Text(AppLocalizations.of(context)!.loginSubtitle,
                                textAlign: TextAlign.center,
                                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                      color: colorScheme.onSurfaceVariant,
                                    ),
                              ),
                              SizedBox(height: 32),

                              Form(
                                key: _formKey,
                                child: Column(
                                  children: [
                                    TextFormField(
                                      controller: _emailController,
                                      keyboardType: TextInputType.emailAddress,
                                      validator: (value) {
                                        if (value == null || value.isEmpty) {
                                          return 'Please enter your email';
                                        }
                                        if (!value.contains('@')) {
                                          return 'Please enter a valid email address';
                                        }
                                        return null;
                                      },
                                      decoration: InputDecoration(
                                        labelText: AppLocalizations.of(context)!.emailLabel,
                                        prefixIcon: Icon(Icons.email_outlined, color: colorScheme.primary),
                                        border: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(12),
                                          borderSide: BorderSide.none,
                                        ),
                                        filled: true,
                                        fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: isDark ? 0.3 : 0.5),
                                      ),
                                    ),
                                    SizedBox(height: 20),

                                    // Password Field
                                    TextFormField(
                                      controller: _passwordController,
                                      obscureText: _obscurePassword,
                                      validator: (value) {
                                        if (value == null || value.isEmpty) {
                                          return 'Please enter your password';
                                        }
                                        return null;
                                      },
                                      decoration: InputDecoration(
                                        labelText: AppLocalizations.of(context)!.passwordLabel,
                                        prefixIcon: Icon(Icons.lock_outline, color: colorScheme.primary),
                                        suffixIcon: IconButton(
                                          icon: Icon(
                                            _obscurePassword
                                                ? Icons.visibility_off_outlined
                                                : Icons.visibility_outlined,
                                          ),
                                          onPressed: () {
                                            HapticFeedback.selectionClick();
                                            setState(() {
                                              _obscurePassword = !_obscurePassword;
                                            });
                                          },
                                        ),
                                        border: OutlineInputBorder(
                                          borderRadius: BorderRadius.circular(12),
                                          borderSide: BorderSide.none,
                                        ),
                                        filled: true,
                                        fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: isDark ? 0.3 : 0.5),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              SizedBox(height: 12),

                              // Forgot Password
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton(
                                  onPressed: () {
                                    HapticFeedback.lightImpact();
                                  },
                                  style: TextButton.styleFrom(
                                    foregroundColor: colorScheme.primary,
                                  ),
                                  child: Text(AppLocalizations.of(context)!.forgotPassword,
                                    style: const TextStyle(fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ),
                              SizedBox(height: 32),

                              // Login Button
                              Consumer<AuthProvider>(
                                builder: (context, auth, _) {
                                  final loginBtn = ElevatedButton(
                                    onPressed: auth.isLoading ? null : _login,
                                    style: ElevatedButton.styleFrom(
                                      padding: const EdgeInsets.symmetric(vertical: 20),
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      backgroundColor: colorScheme.primary,
                                      foregroundColor: colorScheme.onPrimary,
                                      elevation: 8,
                                      shadowColor: colorScheme.primary.withValues(alpha: 0.5),
                                    ),
                                    child: auth.isLoading
                                        ? SizedBox(
                                            height: 20,
                                            width: 20,
                                            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                                          )
                                        : Text(AppLocalizations.of(context)!.loginButton,
                                            style: const TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.bold,
                                              letterSpacing: 2,
                                            ),
                                          ),
                                  ).animate().shimmer(delay: 2.seconds, duration: 1500.ms, curve: Curves.easeInOut);

                                  if (_canUseBiometrics) {
                                    return Row(
                                      children: [
                                        Expanded(child: loginBtn),
                                        SizedBox(width: 16),
                                        Container(
                                          height: 58,
                                          width: 58,
                                          decoration: BoxDecoration(
                                            color: colorScheme.primaryContainer.withValues(alpha: 0.5),
                                            borderRadius: BorderRadius.circular(12),
                                            border: Border.all(
                                              color: colorScheme.primary.withValues(alpha: 0.2),
                                              width: 1.5,
                                            ),
                                          ),
                                          child: IconButton(
                                            icon: Icon(Icons.fingerprint_rounded, size: 28, color: colorScheme.primary),
                                            onPressed: auth.isLoading ? null : _loginWithBiometrics,
                                          ),
                                        ),
                                      ],
                                    );
                                  }
                                  return loginBtn;
                                },
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    SizedBox(height: 32),
                    
                    // Footer
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(AppLocalizations.of(context)!.dontHaveAnAccount,
                          style: TextStyle(color: colorScheme.onSurfaceVariant),
                        ),
                        TextButton(
                          onPressed: () {
                            HapticFeedback.lightImpact();
                          },
                          child: Text(AppLocalizations.of(context)!.contactAdmin,
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
                  ].animate(interval: 100.ms).fade(duration: 600.ms).slideY(begin: 0.2, curve: Curves.easeOutQuart),
                  ),
                ),
              ),
            ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
