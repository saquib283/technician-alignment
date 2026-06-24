import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/locale_provider.dart';
import 'package:technician_alignment/services/translation_service.dart';
import 'package:hive_flutter/hive_flutter.dart';

class AiTranslatedText extends StatefulWidget {
  final String text;
  final TextStyle? style;
  final TextAlign? textAlign;
  final TextOverflow? overflow;
  final int? maxLines;
  final bool softWrap;

  const AiTranslatedText(
    this.text, {
    super.key,
    this.style,
    this.textAlign,
    this.overflow,
    this.maxLines,
    this.softWrap = true,
  });

  @override
  State<AiTranslatedText> createState() => _AiTranslatedTextState();
}

class _AiTranslatedTextState extends State<AiTranslatedText> {
  final TranslationService _translationService = TranslationService();
  String _displayText = '';
  
  @override
  void initState() {
    super.initState();
    _displayText = widget.text;
  }

  String _lastTargetLang = 'en';
  bool _isInitialized = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Watch LocaleProvider so we rebuild when it changes
    final targetLang = Provider.of<LocaleProvider>(context, listen: true).locale?.languageCode ?? 'en';
    if (!_isInitialized || _lastTargetLang != targetLang) {
      _isInitialized = true;
      _lastTargetLang = targetLang;
      _handleTranslation(targetLang);
    }
  }

  @override
  void didUpdateWidget(covariant AiTranslatedText oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.text != widget.text) {
      _displayText = widget.text;
      _handleTranslation(_lastTargetLang);
    }
  }

  Future<void> _handleTranslation(String targetLang) async {
    if (!mounted) return;

    if (targetLang == 'en' || widget.text.trim().isEmpty) {
      if (_displayText != widget.text) {
        setState(() => _displayText = widget.text);
      }
      return;
    }

    // Fast path: check cache synchronously if possible to avoid flicker
    try {
      final box = Hive.box('translations');
      final cacheKey = '${targetLang}_${widget.text.hashCode}';
      if (box.containsKey(cacheKey)) {
        final cached = box.get(cacheKey) as String;
        if (_displayText != cached) {
          setState(() => _displayText = cached);
        }
        return;
      }
    } catch (_) {
      // Box might not be open yet, ignore and fallback to async fetch
    }

    // Async translation fetch
    try {
      final translated = await _translationService.getTranslation(widget.text, targetLang);
      if (mounted) {
        setState(() {
          _displayText = translated;
        });
      }
    } catch (_) {
      if (mounted) {
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Text(
      _displayText,
      style: widget.style,
      textAlign: widget.textAlign,
      overflow: widget.overflow,
      maxLines: widget.maxLines,
      softWrap: widget.softWrap,
    );
  }
}
