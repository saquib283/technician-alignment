import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/providers/locale_provider.dart';
import 'package:technician_alignment/screens/notifications_screen.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/user_avatar.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class GlobalAppBar extends StatelessWidget implements PreferredSizeWidget {
  const GlobalAppBar({super.key});

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  String _getGreeting(BuildContext context) {
    final hour = DateTime.now().hour;
    if (hour >= 20 || hour < 4) {
      return AppLocalizations.of(context)?.greetingNight ?? 'Good Night,';
    } else if (hour < 12) {
      return AppLocalizations.of(context)?.greetingMorning ?? 'Good Morning,';
    } else if (hour < 17) {
      return AppLocalizations.of(context)?.greetingAfternoon ?? 'Good Afternoon,';
    } else {
      return AppLocalizations.of(context)?.greetingEvening ?? 'Good Evening,';
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final user = context.watch<AuthProvider>().user;
    final userRole = user?['role'];

    // Generate accurate user photo URL
    String rawUrl = user?['profilePhotoUrl'] ?? '';
    if (rawUrl.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      rawUrl = host + rawUrl;
    }
    final photoUrl = rawUrl.isNotEmpty ? rawUrl : null;

    return AppBar(
      elevation: 0,
      backgroundColor: Colors.transparent,
      title: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AiTranslatedText(
            _getGreeting(context),
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: colorScheme.onSurfaceVariant,
                ),
          ),
          Row(
            children: [
              Flexible(
                child: AiTranslatedText(
                  user?['name'] ?? 'User',
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.bold,
                        color: colorScheme.onSurface,
                      ),
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              if (userRole != null && userRole != 'technician') ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: colorScheme.errorContainer,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  // child: AiTranslatedText(
                  //   userRole.toString().toUpperCase().replaceAll('_', ' '),
                  //   style: TextStyle(
                  //     fontSize: 9,
                  //     fontWeight: FontWeight.bold,
                  //     color: colorScheme.onErrorContainer,
                  //   ),
                  // ),
                ),
              ],
            ],
          ),
        ],
      ),
      actions: [
        // Language Switcher (Visible to all users)
        Padding(
          padding: const EdgeInsetsDirectional.only(end: 8.0),
          child: DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: context.watch<LocaleProvider>().locale?.languageCode ?? 'en',
              icon: Icon(Icons.language_rounded, color: colorScheme.onSurfaceVariant),
              items: [
                DropdownMenuItem(value: 'en', child: Text(AppLocalizations.of(context)!.en, style: TextStyle(fontWeight: FontWeight.bold))),
                DropdownMenuItem(value: 'hi', child: Text(AppLocalizations.of(context)!.hi, style: TextStyle(fontWeight: FontWeight.bold))),
                DropdownMenuItem(value: 'ur', child: Text(AppLocalizations.of(context)!.ur, style: TextStyle(fontWeight: FontWeight.bold))),
              ],
              onChanged: (val) {
                if (val != null) {
                  HapticFeedback.lightImpact();
                  context.read<LocaleProvider>().setLocale(Locale(val));
                }
              },
            ),
          ),
        ),
        // Notifications
        IconButton(
          icon: Icon(Icons.notifications_none_rounded, color: colorScheme.onSurfaceVariant),
          onPressed: () {
            HapticFeedback.lightImpact();
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const NotificationsScreen()),
            );
          },
        ),
        const SizedBox(width: 4),
        // User Profile Drawer Trigger
        Padding(
          padding: const EdgeInsetsDirectional.only(end: 16.0),
          child: GestureDetector(
            onTap: () {
              HapticFeedback.lightImpact();
              Scaffold.of(context).openEndDrawer();
            },
            child: UserAvatar(
              photoUrl: photoUrl,
              name: user?['name'],
              radius: 20,
            ),
          ),
        ),
      ],
    );
  }
}
