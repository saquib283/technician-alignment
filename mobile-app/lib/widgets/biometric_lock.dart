import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:local_auth/local_auth.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

/// Biometric lock screen shown on app resume if enabled.
class BiometricLockScreen extends StatefulWidget {
  final Widget child;

  const BiometricLockScreen({super.key, required this.child});

  @override
  State<BiometricLockScreen> createState() => _BiometricLockScreenState();
}

class _BiometricLockScreenState extends State<BiometricLockScreen> with WidgetsBindingObserver {
  final LocalAuthentication _localAuth = LocalAuthentication();
  bool _isLocked = false;
  bool _biometricEnabled = false;
  bool _isAuthenticating = false;
  bool _initialized = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _checkBiometricSettings();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (!_biometricEnabled) return;

    if (state == AppLifecycleState.paused || state == AppLifecycleState.hidden) {
      // App went to background — lock it
      setState(() => _isLocked = true);
    } else if (state == AppLifecycleState.resumed && _isLocked) {
      // App came back — require biometric
      _authenticate();
    }
  }

  Future<void> _checkBiometricSettings() async {
    final prefs = await SharedPreferences.getInstance();
    _biometricEnabled = prefs.getBool('biometric_enabled') ?? false;

    if (_biometricEnabled) {
      final canAuth = await _localAuth.canCheckBiometrics;
      final isDeviceSupported = await _localAuth.isDeviceSupported();

      if (!canAuth || !isDeviceSupported) {
        _biometricEnabled = false;
      }
    }

    setState(() => _initialized = true);
  }

  Future<void> _authenticate() async {
    if (_isAuthenticating) return;
    setState(() => _isAuthenticating = true);

    try {
      final didAuthenticate = await _localAuth.authenticate(
        localizedReason: 'Authenticate to access Mystery Rooms Technician App',
        biometricOnly: false, // Allow PIN/Pattern fallback
        persistAcrossBackgrounding: true,
      );

      if (didAuthenticate) {
        setState(() {
          _isLocked = false;
          _isAuthenticating = false;
        });
      } else {
        setState(() => _isAuthenticating = false);
      }
    } on PlatformException catch (e) {
      setState(() => _isAuthenticating = false);
      debugPrint('Biometric auth error: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_initialized) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    if (!_isLocked || !_biometricEnabled) {
      return widget.child;
    }

    // Lock screen
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              Theme.of(context).colorScheme.primary,
              Theme.of(context).colorScheme.primaryContainer,
            ],
          ),
        ),
        child: SafeArea(
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: Colors.white.withAlpha(40),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.lock_outline_rounded,
                    size: 64,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 32),
                Text(AppLocalizations.of(context)!.appLocked,
                  style: GoogleFonts.outfit(
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 8),
                Text(AppLocalizations.of(context)!.authenticateToContinue,
                  style: GoogleFonts.inter(
                    fontSize: 16,
                    color: Colors.white70,
                  ),
                ),
                const SizedBox(height: 48),
                ElevatedButton.icon(
                  onPressed: _isAuthenticating ? null : _authenticate,
                  icon: const Icon(Icons.fingerprint, size: 24),
                  label: AiTranslatedText(
                    _isAuthenticating ? 'Authenticating...' : 'Unlock',
                    style: GoogleFonts.inter(fontSize: 16, fontWeight: FontWeight.w600),
                  ),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: Theme.of(context).colorScheme.primary,
                    padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                    elevation: 4,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Toggle widget for settings page to enable/disable biometric lock.
class BiometricToggle extends StatefulWidget {
  const BiometricToggle({super.key});

  @override
  State<BiometricToggle> createState() => _BiometricToggleState();
}

class _BiometricToggleState extends State<BiometricToggle> {
  final LocalAuthentication _localAuth = LocalAuthentication();
  bool _isEnabled = false;
  bool _isAvailable = false;
  List<BiometricType> _availableBiometrics = [];

  @override
  void initState() {
    super.initState();
    _loadState();
  }

  Future<void> _loadState() async {
    final canAuth = await _localAuth.canCheckBiometrics;
    final isSupported = await _localAuth.isDeviceSupported();
    _availableBiometrics = await _localAuth.getAvailableBiometrics();

    final prefs = await SharedPreferences.getInstance();
    setState(() {
      _isAvailable = canAuth && isSupported;
      _isEnabled = prefs.getBool('biometric_enabled') ?? false;
    });
  }

  Future<void> _toggle(bool value) async {
    if (value) {
      // Verify biometric before enabling
      final authenticated = await _localAuth.authenticate(
        localizedReason: 'Verify your identity to enable biometric lock',
      );
      if (!authenticated) return;
    }

    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('biometric_enabled', value);
    setState(() => _isEnabled = value);
  }

  String _getBiometricLabel() {
    if (_availableBiometrics.contains(BiometricType.face)) return 'Face ID';
    if (_availableBiometrics.contains(BiometricType.fingerprint)) return 'Fingerprint';
    return 'Biometric Lock';
  }

  @override
  Widget build(BuildContext context) {
    if (!_isAvailable) return const SizedBox.shrink();

    return SwitchListTile(
      title: AiTranslatedText(_getBiometricLabel(), style: GoogleFonts.inter(fontWeight: FontWeight.w500)),
      subtitle: Text(AppLocalizations.of(context)!.requireAuthenticationWhenOpeningTheApp,
        style: GoogleFonts.inter(fontSize: 12, color: Colors.grey[600]),
      ),
      secondary: Icon(
        _availableBiometrics.contains(BiometricType.face)
            ? Icons.face
            : Icons.fingerprint,
        color: Theme.of(context).colorScheme.primary,
      ),
      value: _isEnabled,
      onChanged: _toggle,
    );
  }
}
