import 'package:hive_flutter/hive_flutter.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'dart:async';

class TranslationService {
  static final TranslationService _instance = TranslationService._internal();
  factory TranslationService() => _instance;
  TranslationService._internal();

  final ApiService _apiService = ApiService();
  static const String _translationsBoxName = 'translations';

  final List<String> _batchQueue = [];
  final List<Completer<String>> _batchCompleters = [];
  Timer? _batchTimer;
  String _currentBatchLang = 'en';

  /// Get translation from cache or fetch it
  Future<String> getTranslation(String text, String targetLang) async {
    if (targetLang == 'en' || text.trim().isEmpty) return text;

    final box = Hive.box(_translationsBoxName);
    final cacheKey = '${targetLang}_${text.hashCode}';

    // Check cache
    if (box.containsKey(cacheKey)) {
      return box.get(cacheKey) as String;
    }

    // Fast-track if changing languages while batching                                                                                      
    if (_batchQueue.isNotEmpty && _currentBatchLang != targetLang) {
      _processBatch();
    }
    
    _currentBatchLang = targetLang;

    final completer = Completer<String>();
    _batchQueue.add(text);
    _batchCompleters.add(completer);

    _batchTimer?.cancel();
    _batchTimer = Timer(const Duration(milliseconds: 50), _processBatch);

    return completer.future;
  }

  Future<void> _processBatch() async {
    if (_batchQueue.isEmpty) return;

    final texts = List<String>.from(_batchQueue);
    final completers = List<Completer<String>>.from(_batchCompleters);
    final targetLang = _currentBatchLang;

    _batchQueue.clear();
    _batchCompleters.clear();

    try {
      final translatedTexts = await _apiService.translateTexts(texts, targetLang);
      final box = Hive.box(_translationsBoxName);

      for (int i = 0; i < texts.length; i++) {
        final cacheKey = '${targetLang}_${texts[i].hashCode}';
        final translatedText = i < translatedTexts.length ? translatedTexts[i] : texts[i];
        
        await box.put(cacheKey, translatedText);
        if (!completers[i].isCompleted) {
          completers[i].complete(translatedText);
        }
      }
    } catch (e) {
      for (int i = 0; i < texts.length; i++) {
        if (!completers[i].isCompleted) {
          completers[i].complete(texts[i]);
        }
      }
    }
  }

  /// Clear translations cache if needed
  Future<void> clearCache() async {
    final box = Hive.box(_translationsBoxName);
    await box.clear();
  }
}
