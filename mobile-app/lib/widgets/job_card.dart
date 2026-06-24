import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:technician_alignment/screens/job_details_screen.dart';
import 'package:technician_alignment/utils/formatters.dart';
import 'package:technician_alignment/utils/theme_constants.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';

class JobCard extends StatelessWidget {
  final String title;
  final String subtitle;
  final String status;
  final String? priority;
  final IconData icon;
  final Map<String, dynamic>? job;
  final bool isHero;

  const JobCard({
    super.key,
    required this.title,
    required this.subtitle,
    required this.status,
    this.priority,
    required this.icon,
    this.job,
    this.isHero = false,
  });



  Color _getPriorityAccent(String? priority) {
    switch (priority) {
      case 'Urgent':
        return Colors.red;
      case 'High':
        return Colors.orange;
      case 'Medium':
        return Colors.amber;
      case 'Low':
        return Colors.green;
      default:
        return Colors.transparent;
    }
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final statusColor = Formatters.getJobStateColor(job?['state']);
    final accentColor = _getPriorityAccent(priority);

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: isDark
            ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.5)
            : colorScheme.surface,
        borderRadius: AppRadii.cardRadius,
        border: Border.all(
          color: colorScheme.outlineVariant.withValues(alpha: 0.2),
        ),
        boxShadow: isDark
            ? []
            : [
                BoxShadow(
                  color: colorScheme.shadow.withValues(alpha: 0.04),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: AppRadii.cardRadius,
          onTap: () {
            HapticFeedback.lightImpact();
            if (job != null) {
              Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => JobDetailsScreen(job: job!)),
              );
            }
          },
          child: IntrinsicHeight(
            child: Row(
              children: [
                // Priority accent strip
                if (accentColor != Colors.transparent)
                  Container(
                    width: 4,
                    decoration: BoxDecoration(
                      color: accentColor,
                      borderRadius: BorderRadius.only(
                        topLeft: Radius.circular(AppRadii.cardRadiusValue),
                        bottomLeft: Radius.circular(AppRadii.cardRadiusValue),
                      ),
                    ),
                  ),
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(
                      left: accentColor != Colors.transparent ? 12 : 16,
                      right: 16,
                      top: 14,
                      bottom: 14,
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: colorScheme.primaryContainer.withValues(alpha: 0.4),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Icon(icon, color: colorScheme.primary, size: 22),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              AiTranslatedText(
                                title,
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 18,
                                  color: colorScheme.onSurface,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              const SizedBox(height: 4),
                              AiTranslatedText(
                                subtitle,
                                style: TextStyle(
                                  color: colorScheme.onSurfaceVariant,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w500,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              // External ticket reference
                              if (job?['externalTicketNo'] != null) ...[
                                const SizedBox(height: 4),
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: Colors.indigo.withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(6),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(Icons.confirmation_number_outlined, size: 10, color: Colors.indigo.shade400),
                                      const SizedBox(width: 4),
                                      AiTranslatedText(
                                        job!['externalTicketNo'],
                                        style: TextStyle(
                                          color: Colors.indigo.shade600,
                                          fontSize: 10,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const SizedBox(width: 8),
                        Flexible(
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: statusColor.withValues(alpha: 0.15),
                              borderRadius: AppRadii.defaultRadius,
                            ),
                            child: AiTranslatedText(
                              Formatters.formatJobState(context, status),
                              style: TextStyle(
                                color: statusColor,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ),
                      ],
                    ),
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
