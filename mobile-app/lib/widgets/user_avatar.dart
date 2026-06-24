import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class UserAvatar extends StatelessWidget {
  final String? photoUrl;
  final String? name;
  final double radius;

  const UserAvatar({
    super.key,
    this.photoUrl,
    this.name,
    this.radius = 20,
  });

  @override
  Widget build(BuildContext context) {
    bool validUrl = photoUrl != null && photoUrl!.isNotEmpty && !photoUrl!.contains('ui-avatars.com');
    String? finalUrl = photoUrl;

    if (validUrl && finalUrl!.startsWith('/')) {
      final host = ApiService.baseUrl.replaceAll('/api/mobile', '');
      finalUrl = host + finalUrl;
    }
    
    final fallbackInitial = (name != null && name!.isNotEmpty) ? name![0].toUpperCase() : '?';
    final colorScheme = Theme.of(context).colorScheme;

    if (validUrl) {
      return CircleAvatar(
        radius: radius,
        backgroundColor: colorScheme.primaryContainer,
        backgroundImage: NetworkImage(finalUrl!),
        onBackgroundImageError: (e, s) {},
        child: const SizedBox.shrink(),
      );
    }

    return CircleAvatar(
      radius: radius,
      backgroundColor: colorScheme.primary,
      foregroundColor: colorScheme.onPrimary,
      child: AiTranslatedText(fallbackInitial, style: TextStyle(fontWeight: FontWeight.bold, fontSize: radius * 0.8)),
    );
  }
}
