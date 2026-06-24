import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/login_screen.dart';
import 'package:technician_alignment/screens/profile_screen.dart';
import 'package:technician_alignment/screens/admin/user_management/user_list_screen.dart';

import 'package:technician_alignment/screens/expenses_screen.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/main.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/screens/technician/attendance_dashboard_screen.dart';
import 'package:technician_alignment/screens/admin/attendance/admin_attendance_screen.dart';

class GlobalDrawer extends StatelessWidget {
  const GlobalDrawer({super.key});

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final user = context.watch<AuthProvider>().user;

    // Generate accurate user photo URL
    String rawUrl = user?['profilePhotoUrl'] ?? '';
    if (rawUrl.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      rawUrl = host + rawUrl;
    }
    final photoUrl = rawUrl.isNotEmpty ? rawUrl : null;
    final String name = user?['name'] ?? 'User';
    final String email = user?['email'] ?? '';
    final String role = user?['role'] ?? '';

    return Drawer(
      backgroundColor: isDark ? const Color(0xFF1E2340) : Colors.white,
      surfaceTintColor: Colors.transparent,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.horizontal(left: Radius.circular(24)),
      ),
      child: Column(
        children: [
          // Enhanced Header
          Container(
            padding: const EdgeInsets.fromLTRB(24, 64, 24, 32),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF14182B) : Colors.blue.shade50,
              borderRadius: const BorderRadius.only(topLeft: Radius.circular(24)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: Colors.white, width: 3),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.1),
                            blurRadius: 12,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: UserAvatar(
                        radius: 36,
                        photoUrl: photoUrl,
                        name: name,
                      ),
                    ),
                    IconButton(
                      icon: Icon(
                        Icons.close_rounded, 
                        color: isDark ? Colors.grey.shade400 : Colors.grey.shade600
                      ),
                      style: IconButton.styleFrom(
                        backgroundColor: isDark ? Colors.white.withValues(alpha: 0.05) : Colors.white.withValues(alpha: 0.5),
                      ),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                AiTranslatedText( // Names generally shouldn't be translated by the AI model in a way that breaks layout, but I will leave name as is
                  name,
                  style: TextStyle(
                    color: isDark ? Colors.white : Colors.black87,
                    fontWeight: FontWeight.w800,
                    fontSize: 22,
                  ),
                ),
                const SizedBox(height: 4),
                AiTranslatedText( // Email shouldn't be translated
                  email,
                  style: TextStyle(
                    color: isDark ? Colors.grey.shade400 : Colors.blue.shade700,
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
          
          const SizedBox(height: 16),
          
          // Scrollable Menu Items
          Expanded(
            child: ListView(
              padding: const EdgeInsets.only(top: 0, bottom: 24),
              children: [
                _buildDrawerItem(
                  context: context,
                  icon: Icons.person_outline_rounded,
                  title: AppLocalizations.of(context)?.updateProfile ?? 'Update Profile',
                  onTap: () {
                    Navigator.pop(context);
                    Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen()));
                  },
                ),

                if (role == 'technician' || role == 'internal_technician' || role == 'external_technician')
                  _buildDrawerItem(
                    context: context,
                    icon: Icons.fingerprint_rounded,
                    title: 'Attendance & Leave',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const AttendanceDashboardScreen()));
                    },
                  ),

                if (role == 'technician' || role == 'internal_technician' || role == 'external_technician')
                  _buildDrawerItem(
                    context: context,
                    icon: Icons.receipt_long_rounded,
                    title: 'Expenses',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const ExpensesScreen()));
                    },
                  ),

                if (role == 'admin' || role == 'operation' || role == 'hr')
                  _buildDrawerItem(
                    context: context,
                    icon: Icons.people_alt_outlined,
                    title: 'User Management',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const UserListScreen()));
                    },
                  ),

                if (role == 'admin' || role == 'operation' || role == 'hr')
                  _buildDrawerItem(
                    context: context,
                    icon: Icons.event_available,
                    title: 'Attendance & Leaves',
                    onTap: () {
                      Navigator.pop(context);
                      Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminAttendanceScreen()));
                    },
                  ),
                
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                  child: Divider(),
                ),

                // Theme Switcher
                _buildDrawerItem(
                  context: context,
                  icon: isDark ? Icons.light_mode_rounded : Icons.dark_mode_rounded,
                  title: isDark ? 'Light Mode' : 'Dark Mode',
                  onTap: () {
                    themeNotifier.value = isDark ? ThemeMode.light : ThemeMode.dark;
                    Navigator.pop(context);
                  },
                ),
              ],
            ),
          ),

          // Logout fixed at bottom
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 16),
              child: _buildDrawerItem(
                context: context,
                icon: Icons.logout_rounded,
                title: AppLocalizations.of(context)?.logout ?? 'Logout',
                isDestructive: true,
                onTap: () async {
                  await context.read<AuthProvider>().logout();
                  if (!context.mounted) return;
                  Navigator.of(context).pushAndRemoveUntil(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                    (route) => false,
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDrawerItem({
    required BuildContext context,
    required IconData icon,
    required String title,
    required VoidCallback onTap,
    bool isDestructive = false,
  }) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    
    final Color itemColor = isDestructive 
      ? Colors.red.shade600 
      : (isDark ? Colors.blue.shade300 : Colors.blue.shade700);
      
    final Color bgColor = isDestructive
      ? Colors.red.withValues(alpha: 0.1)
      : (isDark ? Colors.white.withValues(alpha: 0.05) : Colors.blue.withValues(alpha: 0.08));

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: bgColor,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(icon, color: itemColor, size: 20),
              ),
              const SizedBox(width: 16),
              AiTranslatedText(
                title,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: isDestructive 
                    ? Colors.red.shade600 
                    : (isDark ? Colors.white : Colors.black87),
                ),
              ),
              const Spacer(),
              Icon(
                Icons.chevron_right_rounded, 
                color: isDark ? Colors.grey.shade600 : Colors.grey.shade400,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
