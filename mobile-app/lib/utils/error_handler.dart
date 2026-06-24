import 'package:flutter/material.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class ErrorHandler {
  /// General error mapping to decide which component to use based on the error string.
  static void handleJobError(BuildContext context, dynamic error) {
    final String errorStr = error.toString();

    if (errorStr.contains('SocketConnection') || errorStr.contains('Failed host lookup')) {
      showErrorBanner(context, AppLocalizations.of(context)!.noInternetConnection, AppLocalizations.of(context)!.checkNetwork);
    } else if (errorStr.contains('too far from the outlet') || errorStr.contains('All mandatory checklist items')) {
      showErrorDialog(context, AppLocalizations.of(context)!.actionBlocked, errorStr.replaceAll('Exception: ', ''));
    } else if (errorStr.contains('Invalid') || errorStr.contains('required')) {
      showErrorSnackbar(context, errorStr.replaceAll('Exception: ', ''));
    } else {
      showErrorBottomSheet(context, AppLocalizations.of(context)!.somethingWentWrong, errorStr);
    }
  }

  static void handleAuthError(BuildContext context, dynamic error) {
    final String errorStr = error.toString();
    if (errorStr.contains('locked') || errorStr.contains('disabled')) {
      showErrorBottomSheet(context, AppLocalizations.of(context)!.accountLocked, errorStr);
    } else {
      showErrorSnackbar(context, errorStr.replaceAll('Exception: ', ''));
    }
  }

  // --- UI Components ---

  static void showErrorSnackbar(BuildContext context, String message) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        behavior: SnackBarBehavior.floating,
        backgroundColor: Theme.of(context).colorScheme.error,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        margin: const EdgeInsets.all(12),
        duration: const Duration(seconds: 4),
      ),
    );
  }

  static void showSuccessToast(BuildContext context, String message) {
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.check_circle, color: Colors.white),
            const SizedBox(width: 8),
            Expanded(child: Text(message)),
          ],
        ),
        behavior: SnackBarBehavior.floating,
        backgroundColor: Colors.green.shade700,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(30)),
        margin: const EdgeInsets.only(bottom: 24, left: 48, right: 48),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  static void showErrorDialog(BuildContext context, String title, String message) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const Icon(Icons.warning_amber_rounded, color: Colors.red, size: 48),
        title: Text(title),
        content: Text(message, textAlign: TextAlign.center),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        actions: [
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: Text(AppLocalizations.of(context)!.understood),
          ),
        ],
      ),
    );
  }

  static void showErrorBottomSheet(BuildContext context, String title, String message) {
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.grey.shade400,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 24),
            Icon(Icons.error_outline_rounded, color: Theme.of(context).colorScheme.error, size: 64),
            const SizedBox(height: 16),
            Text(
              title,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 12),
            Text(
              message.replaceAll('Exception: ', ''),
              textAlign: TextAlign.center,
              style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: Text(AppLocalizations.of(context)!.close),
              ),
            ),
          ],
        ),
      ),
    );
  }

  static void showErrorBanner(BuildContext context, String title, String message) {
    ScaffoldMessenger.of(context).hideCurrentMaterialBanner();
    ScaffoldMessenger.of(context).showMaterialBanner(
      MaterialBanner(
        content: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
            Text(message),
          ],
        ),
        leading: const Icon(Icons.wifi_off_rounded, color: Colors.orange),
        backgroundColor: Colors.orange.shade50,
        actions: [
          TextButton(
            onPressed: () => ScaffoldMessenger.of(context).hideCurrentMaterialBanner(),
            child: Text(AppLocalizations.of(context)!.dismiss),
          ),
        ],
      ),
    );
  }
}
