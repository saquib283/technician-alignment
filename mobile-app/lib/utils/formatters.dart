import 'package:flutter/material.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class Formatters {
  static String formatJobState(BuildContext context, String? state) {
    final loc = AppLocalizations.of(context)!;
    if (state == null) return loc.statePending;
    switch (state) {
      case 'Created': return loc.stateCreated;
      case 'Assigned': return loc.stateAssigned;
      case 'Accepted': return loc.stateAccepted;
      case 'EnRoute': return loc.stateOnTheWay;
      case 'OnSite': return loc.stateAtLocation;
      case 'InProgress': return loc.stateInProgress;
      case 'OnHold': return loc.stateOnHold;
      case 'AwaitingConfirmation': return loc.stateAwaitingConfirmation;
      case 'Completed': return loc.stateCompleted;
      case 'QRIssued': return loc.stateQRIssued;
      case 'Onboarded': return loc.stateOnboarded;
      case 'AwaitingRating': return loc.stateAwaitingRating;
      case 'Cancelled': return loc.stateCancelled;
      default: return state;
    }
  }

  static Color getJobStateColor(String? state) {
    if (state == null) return Colors.orange;
    switch (state) {
      case 'Created':
      case 'Assigned':
      case 'Accepted':
      case 'OnHold':
        return Colors.orange;
      case 'EnRoute':
      case 'OnSite':
      case 'InProgress':
      case 'AwaitingConfirmation':
        return Colors.blue;
      case 'Completed':
      case 'Onboarded':
        return Colors.green;
      case 'Cancelled':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}
