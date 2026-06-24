import 'dart:convert';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'dart:async';
import 'package:http/http.dart' as http;
import 'package:technician_alignment/services/api_service.dart';

/// Offline-first service that caches jobs/checklists locally
/// and queues status updates and media uploads for sync.
class OfflineService {
  static final OfflineService _instance = OfflineService._internal();
  factory OfflineService() => _instance;
  OfflineService._internal();

  static const String _jobsBoxName = 'cached_jobs';
  static const String _checklistsBoxName = 'cached_checklists';
  static const String _queueBoxName = 'sync_queue';
  static const String _translationsBoxName = 'translations';

  bool _initialized = false;
  bool _isOnline = true;
  StreamSubscription? _connectivitySub;
  final ApiService _apiService = ApiService();

  bool get isOnline => _isOnline;

  /// Initialize Hive and start monitoring connectivity.
  Future<void> init() async {
    if (_initialized) return;

    await Hive.initFlutter();
    await Hive.openBox(_jobsBoxName);
    await Hive.openBox(_checklistsBoxName);
    await Hive.openBox(_queueBoxName);
    await Hive.openBox(_translationsBoxName);

    // Start monitoring connectivity
    _connectivitySub = Connectivity()
        .onConnectivityChanged
        .listen((List<ConnectivityResult> results) {
      final wasOffline = !_isOnline;
      _isOnline = results.isNotEmpty &&
          !results.every((r) => r == ConnectivityResult.none);

      if (wasOffline && _isOnline) {
        // Back online — flush the queue
        _flushSyncQueue();
      }
    });

    // Check initial connectivity
    final result = await Connectivity().checkConnectivity();
    _isOnline = result.isNotEmpty &&
        !result.every((r) => r == ConnectivityResult.none);

    _initialized = true;
  }

  /// Cache jobs list locally.
  Future<void> cacheJobs(List<dynamic> jobs) async {
    final box = Hive.box(_jobsBoxName);
    await box.put('jobs', json.encode(jobs));
    await box.put('cached_at', DateTime.now().toIso8601String());
  }

  /// Get cached jobs (returns null if no cache).
  List<dynamic>? getCachedJobs() {
    final box = Hive.box(_jobsBoxName);
    final data = box.get('jobs');
    if (data == null) return null;
    return json.decode(data) as List<dynamic>;
  }

  /// Cache a checklist for a specific job.
  Future<void> cacheChecklist(String jobId, Map<String, dynamic> checklist) async {
    final box = Hive.box(_checklistsBoxName);
    await box.put(jobId, json.encode(checklist));
  }

  /// Get cached checklist for a job.
  Map<String, dynamic>? getCachedChecklist(String jobId) {
    final box = Hive.box(_checklistsBoxName);
    final data = box.get(jobId);
    if (data == null) return null;
    return json.decode(data) as Map<String, dynamic>;
  }

  /// Queue a status update for later sync.
  Future<void> queueStatusUpdate(String jobId, String status, {String? otp, double? lat, double? lng}) async {
    final box = Hive.box(_queueBoxName);
    final queue = _getQueue(box);

    queue.add({
      'type': 'status_update',
      'jobId': jobId,
      'status': status,
      'otp': otp,
      'lat': lat,
      'lng': lng,
      'timestamp': DateTime.now().toIso8601String(),
    });

    await box.put('queue', json.encode(queue));

    // Try to flush immediately if online
    if (_isOnline) {
      _flushSyncQueue();
    }
  }

  /// Queue a punch action for later sync.
  Future<void> queuePunch(String action, double lat, double lng, {String? overrideReason, String? overridePhoto}) async {
    final box = Hive.box(_queueBoxName);
    final queue = _getQueue(box);

    queue.add({
      'type': 'punch',
      'action': action, // 'in' or 'out'
      'lat': lat,
      'lng': lng,
      'overrideReason': overrideReason,
      'overridePhoto': overridePhoto,
      'timestamp': DateTime.now().toIso8601String(),
    });

    await box.put('queue', json.encode(queue));

    if (_isOnline) {
      _flushSyncQueue();
    }
  }

  /// Queue a media upload for later sync.
  Future<void> queueMediaUpload(String jobId, String checklistItemId, String filePath, String mediaType) async {
    final box = Hive.box(_queueBoxName);
    final queue = _getQueue(box);

    queue.add({
      'type': 'media_upload',
      'jobId': jobId,
      'checklistItemId': checklistItemId,
      'filePath': filePath,
      'mediaType': mediaType,
      'timestamp': DateTime.now().toIso8601String(),
    });

    await box.put('queue', json.encode(queue));

    if (_isOnline) {
      _flushSyncQueue();
    }
  }

  /// Get the number of pending sync items.
  int get pendingCount {
    final box = Hive.box(_queueBoxName);
    return _getQueue(box).length;
  }

  /// Flush the sync queue — process all pending items.
  Future<void> _flushSyncQueue() async {
    final box = Hive.box(_queueBoxName);
    final queue = _getQueue(box);

    if (queue.isEmpty) return;

    final token = await _apiService.getToken();
    if (token == null) return;

    final remaining = <Map<String, dynamic>>[];

    for (final item in queue) {
      try {
        if (item['type'] == 'status_update') {
          final response = await http.patch(
            Uri.parse('${ApiService.baseUrl}/jobs/${item['jobId']}/status'),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer $token',
            },
            body: json.encode({
              'status': item['status'],
              'otp': item['otp'],
              'lat': item['lat'],
              'lng': item['lng'],
            }),
          );

          if (response.statusCode != 200) {
            remaining.add(item); // Retry later
          }
        } else if (item['type'] == 'punch') {
          final isPunchIn = item['action'] == 'in';
          final response = await (isPunchIn ? http.post : http.patch)(
            Uri.parse('${ApiService.baseUrl}/punch'),
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer $token',
            },
            body: json.encode({
              'lat': item['lat'].toString(),
              'lng': item['lng'].toString(),
              'overrideReason': item['overrideReason'],
              'overridePhoto': item['overridePhoto'],
            }),
          );

          if (response.statusCode != 200) {
            remaining.add(item);
          }
        }
        // Media uploads would go here with multipart requests
      } catch (e) {
        remaining.add(item); // Retry on error
      }
    }

    await box.put('queue', json.encode(remaining));
  }

  List<Map<String, dynamic>> _getQueue(Box box) {
    final data = box.get('queue');
    if (data == null) return [];
    return (json.decode(data) as List).cast<Map<String, dynamic>>();
  }

  /// Clean up resources.
  void dispose() {
    _connectivitySub?.cancel();
  }
}
