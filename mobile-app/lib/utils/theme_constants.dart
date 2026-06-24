import 'package:flutter/material.dart';

class AppRadii {
  // Professional, less rounded look matching the web portal (rounded-md / rounded-lg)
  static const double defaultRadiusValue = 12.0;
  static const double cardRadiusValue = 16.0;
  static const double largeRadiusValue = 24.0;
  
  static final BorderRadius defaultRadius = BorderRadius.circular(defaultRadiusValue);
  static final BorderRadius cardRadius = BorderRadius.circular(cardRadiusValue);
  static final BorderRadius largeRadius = BorderRadius.circular(largeRadiusValue);
}

class AppShadows {
  static final List<BoxShadow> subtle = [
    BoxShadow(
      color: Colors.black.withValues(alpha: 0.05),
      blurRadius: 16,
      offset: const Offset(0, 4),
    ),
  ];
  
  static final List<BoxShadow> subtlePrimary = [
    BoxShadow(
      color: const Color(0xFF1E88E5).withValues(alpha: 0.15),
      blurRadius: 16,
      offset: const Offset(0, 8),
    ),
  ];

  static final List<BoxShadow> elevatedAction = [
    BoxShadow(
      color: Colors.black.withValues(alpha: 0.1),
      blurRadius: 24,
      offset: const Offset(0, 12),
    ),
  ];
}

class AppPaddings {
  static const double screen = 24.0;
  static const EdgeInsets screenPadding = EdgeInsets.all(screen);
  static const EdgeInsets cardPadding = EdgeInsets.all(20.0);
  
  // High accessibility touch targets require more padding
  static const EdgeInsets accessibleTouchPadding = EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0);
}

// Accessible Typography and Color System
class AppTheme {
  // High Contrast Colors
  static const Color primaryAction = Color(0xFF1E88E5);
  static const Color successAction = Color(0xFF2E7D32); // Darker green for contrast
  static const Color alertAction = Color(0xFFC62828); // Darker red for contrast
  static const Color surfaceMuted = Color(0xFFF5F7FA);
  
  static const Color textPrimary = Color(0xFF111827); // Almost black for best contrast
  static const Color textSecondary = Color(0xFF4B5563);
  static const Color textMuted = Color(0xFF6B7280);

  // Typography for Non-Tech Users (Larger, High Contrast)
  static const TextStyle headingLarge = TextStyle(
    fontSize: 28,
    fontWeight: FontWeight.w800,
    color: textPrimary,
    letterSpacing: -0.5,
  );

  static const TextStyle headingMedium = TextStyle(
    fontSize: 22,
    fontWeight: FontWeight.w700,
    color: textPrimary,
  );

  static const TextStyle bodyLarge = TextStyle(
    fontSize: 18,
    fontWeight: FontWeight.w500,
    color: textSecondary,
    height: 1.5,
  );

  static const TextStyle bodyMedium = TextStyle(
    fontSize: 16,
    fontWeight: FontWeight.w500,
    color: textSecondary,
    height: 1.5,
  );

  static const TextStyle bodySmall = TextStyle(
    fontSize: 14,
    fontWeight: FontWeight.w500,
    color: textMuted,
    height: 1.5,
  );

  static const TextStyle labelAction = TextStyle(
    fontSize: 18,
    fontWeight: FontWeight.w700,
    letterSpacing: 0.5,
  );
}
