import 'package:flutter/material.dart';
import 'package:flutter/cupertino.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:technician_alignment/screens/permission_screen.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/providers/locale_provider.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'package:technician_alignment/services/offline_service.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/biometric_lock.dart';
import 'package:technician_alignment/utils/theme_constants.dart';

final ValueNotifier<ThemeMode> themeNotifier = ValueNotifier(ThemeMode.system);
final ValueNotifier<Color> seedColorNotifier = ValueNotifier(const Color(0xFF1E88E5));

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Load API base URL (customized or default)
  await ApiService.loadBaseUrl();
  
  // Initialize offline caching (Hive)
  await OfflineService().init();

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => LocaleProvider()),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<Color>(
      valueListenable: seedColorNotifier,
      builder: (_, Color seedColor, _) {
        return ValueListenableBuilder<ThemeMode>(
          valueListenable: themeNotifier,
          builder: (_, ThemeMode currentMode, _) {
            final localeProvider = Provider.of<LocaleProvider>(context);
            final isUrdu = localeProvider.locale?.languageCode == 'ur';

            TextTheme buildTextTheme(TextTheme baseTheme) {
              if (isUrdu) {
                return GoogleFonts.notoNastaliqUrduTextTheme(baseTheme);
              }
              final bodyTheme = GoogleFonts.plusJakartaSansTextTheme(baseTheme);
              final headingTheme = GoogleFonts.outfitTextTheme(baseTheme);
              return bodyTheme.copyWith(
                displayLarge: headingTheme.displayLarge,
                displayMedium: headingTheme.displayMedium,
                displaySmall: headingTheme.displaySmall,
                headlineLarge: headingTheme.headlineLarge,
                headlineMedium: headingTheme.headlineMedium,
                headlineSmall: headingTheme.headlineSmall,
                titleLarge: headingTheme.titleLarge,
                titleMedium: headingTheme.titleMedium,
                titleSmall: headingTheme.titleSmall,
              );
            }

            final lightTextTheme = buildTextTheme(ThemeData.light().textTheme);
            final darkTextTheme = buildTextTheme(ThemeData.dark().textTheme);

            return MaterialApp(
              onGenerateTitle: (context) => AppLocalizations.of(context)!.appTitle,
              debugShowCheckedModeBanner: false,
              locale: localeProvider.locale,
              localizationsDelegates: const [
                AppLocalizations.delegate,
                GlobalMaterialLocalizations.delegate,
                GlobalWidgetsLocalizations.delegate,
                GlobalCupertinoLocalizations.delegate,
              ],
              supportedLocales: const [
                Locale('en'),
                Locale('hi'),
                Locale('ur'),
              ],
              theme: ThemeData(
                textTheme: lightTextTheme,
                colorScheme: ColorScheme.fromSeed(
                  seedColor: seedColor,
                  brightness: Brightness.light,
                ),
                useMaterial3: true,
                cardTheme: CardThemeData(
                  shape: RoundedRectangleBorder(borderRadius: AppRadii.cardRadius),
                  elevation: 0,
                  margin: EdgeInsets.zero,
                ),
                elevatedButtonTheme: ElevatedButtonThemeData(
                  style: ElevatedButton.styleFrom(
                    shape: RoundedRectangleBorder(borderRadius: AppRadii.defaultRadius),
                    padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
                    elevation: 0,
                  ),
                ),
                filledButtonTheme: FilledButtonThemeData(
                  style: FilledButton.styleFrom(
                    shape: RoundedRectangleBorder(borderRadius: AppRadii.defaultRadius),
                    padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
                  ),
                ),
                inputDecorationTheme: InputDecorationTheme(
                  border: OutlineInputBorder(borderRadius: AppRadii.defaultRadius, borderSide: BorderSide.none),
                  filled: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                ),
                pageTransitionsTheme: const PageTransitionsTheme(
                  builders: {
                    TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
                    TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
                  },
                ),
              ),
              darkTheme: ThemeData(
                textTheme: darkTextTheme,
                colorScheme: ColorScheme.fromSeed(
                  seedColor: seedColor,
                  brightness: Brightness.dark,
                ),
                useMaterial3: true,
                cardTheme: CardThemeData(
                  shape: RoundedRectangleBorder(borderRadius: AppRadii.cardRadius),
                  elevation: 0,
                  margin: EdgeInsets.zero,
                ),
                elevatedButtonTheme: ElevatedButtonThemeData(
                  style: ElevatedButton.styleFrom(
                    shape: RoundedRectangleBorder(borderRadius: AppRadii.defaultRadius),
                    padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
                    elevation: 0,
                  ),
                ),
                filledButtonTheme: FilledButtonThemeData(
                  style: FilledButton.styleFrom(
                    shape: RoundedRectangleBorder(borderRadius: AppRadii.defaultRadius),
                    padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 24),
                  ),
                ),
                inputDecorationTheme: InputDecorationTheme(
                  border: OutlineInputBorder(borderRadius: AppRadii.defaultRadius, borderSide: BorderSide.none),
                  filled: true,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
                ),
                pageTransitionsTheme: const PageTransitionsTheme(
                  builders: {
                    TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
                    TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
                  },
                ),
              ),
              themeMode: currentMode,
              home: const BiometricLockScreen(child: PermissionScreen()),
            );
          },
        );
      },
    );
  }
}
