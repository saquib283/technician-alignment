import 'dart:async';
import 'package:geolocator/geolocator.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'dart:convert';
import 'dart:math';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'dart:io';
import 'package:flutter_jailbreak_detection/flutter_jailbreak_detection.dart';
import 'package:battery_plus/battery_plus.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:technician_alignment/router.dart';

/// Callback type for geo-fence breach events.
/// [distance] is the current distance from the outlet in meters.
/// [radius] is the geo-fence radius in meters.
typedef GeoFenceBreachCallback = void Function(double distance, double radius);

/// Background location service that uses Geolocator's foreground stream
/// and Hive for persistent offline storage of location pings.
class BackgroundLocationService {
  static final BackgroundLocationService _instance = BackgroundLocationService._internal();
  factory BackgroundLocationService() => _instance;
  BackgroundLocationService._internal();

  StreamSubscription<Position>? _positionStreamSub;
  Timer? _syncTimer;
  bool _isTracking = false;
  final ApiService _apiService = ApiService();
  final FlutterLocalNotificationsPlugin _notificationsPlugin = FlutterLocalNotificationsPlugin();
  String? _currentJobId;
  
  static const String _pingsBoxName = 'location_pings_queue';
  bool _boxInitialized = false;

  // Geo-fence monitoring state
  double? _outletLat;
  double? _outletLng;
  double? _geoFenceRadius;
  bool _isGeoFenceActive = false;
  bool _hasBreachedGeoFence = false;
  GeoFenceBreachCallback? _onGeoFenceBreach;

  bool get isTracking => _isTracking;
  bool get hasBreachedGeoFence => _hasBreachedGeoFence;

  Future<void> _initBox() async {
    if (_boxInitialized) return;
    await Hive.initFlutter();
    await Hive.openBox(_pingsBoxName);
    _boxInitialized = true;

    const androidInitialize = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosInitialize = DarwinInitializationSettings();
    const initializationSettings = InitializationSettings(android: androidInitialize, iOS: iosInitialize);
    await _notificationsPlugin.initialize(
      settings: initializationSettings,
      onDidReceiveNotificationResponse: (NotificationResponse response) {
         if (response.payload != null && response.payload!.startsWith('geofence_breach_')) {
            final jobId = response.payload!.replaceAll('geofence_breach_', '');
            appRouter.push('/face-verification/$jobId');
         }
      }
    );
  }

  /// Start persistent foreground location tracking.
  Future<void> startTracking({String? jobId}) async {
    if (_isTracking) return;
    _isTracking = true;
    _currentJobId = jobId;
    await _initBox();

    late LocationSettings locationSettings;
    
    if (defaultTargetPlatform == TargetPlatform.android) {
      locationSettings = AndroidSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 10,
        forceLocationManager: true,
        intervalDuration: const Duration(seconds: 30),
        foregroundNotificationConfig: const ForegroundNotificationConfig(
          notificationText: "Tracking your route in the background.",
          notificationTitle: "Technician Tracking Active",
          enableWakeLock: true,
        ),
      );
    } else if (defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.macOS) {
      locationSettings = AppleSettings(
        accuracy: LocationAccuracy.high,
        activityType: ActivityType.automotiveNavigation,
        distanceFilter: 10,
        pauseLocationUpdatesAutomatically: false,
        allowBackgroundLocationUpdates: true,
      );
    } else {
      locationSettings = const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 10,
      );
    }

    _positionStreamSub = Geolocator.getPositionStream(locationSettings: locationSettings).listen((Position position) {
      _handleNewPosition(position);
    });

    // Sync to server every 3 minutes
    _syncTimer = Timer.periodic(const Duration(minutes: 3), (_) {
      _syncQueueToServer();
    });
  }

  /// Stop location tracking.
  void stopTracking() {
    _isTracking = false;
    _currentJobId = null;
    _positionStreamSub?.cancel();
    _positionStreamSub = null;
    _syncTimer?.cancel();
    _syncTimer = null;
    
    // Flush any remaining pings
    _syncQueueToServer();
    stopGeoFenceMonitoring();
  }

  /// Activate geo-fence monitoring for a specific outlet.
  void startGeoFenceMonitoring({
    required double outletLat,
    required double outletLng,
    required double radiusMeters,
    GeoFenceBreachCallback? onBreach,
  }) {
    _outletLat = outletLat;
    _outletLng = outletLng;
    _geoFenceRadius = radiusMeters;
    _isGeoFenceActive = true;
    _hasBreachedGeoFence = false;
    _onGeoFenceBreach = onBreach;
  }

  /// Stop geo-fence monitoring.
  void stopGeoFenceMonitoring() {
    _isGeoFenceActive = false;
    _hasBreachedGeoFence = false;
    _outletLat = null;
    _outletLng = null;
    _geoFenceRadius = null;
    _onGeoFenceBreach = null;
  }

  /// Calculate the Haversine distance between two coordinates in meters.
  static double _haversineDistance(double lat1, double lon1, double lat2, double lon2) {
    const earthRadius = 6371e3; // meters
    final dLat = _degreesToRadians(lat2 - lat1);
    final dLon = _degreesToRadians(lon2 - lon1);
    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_degreesToRadians(lat1)) * cos(_degreesToRadians(lat2)) *
        sin(dLon / 2) * sin(dLon / 2);
    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    return earthRadius * c;
  }

  static double _degreesToRadians(double degrees) => degrees * pi / 180;

  Future<void> _handleNewPosition(Position position) async {
    int batteryLevel = 100;
    try {
      batteryLevel = await Battery().batteryLevel;
    } catch (e) {
      debugPrint('Failed to get battery level: $e');
    }

    // Derive activity from speed
    // 1 m/s = 3.6 km/h. If speed > 1.5 m/s (~5.4 km/h), consider it Moving.
    String activityType = 'Stationary';
    if (position.speed > 1.5) {
      activityType = 'Moving';
    }

    bool isJailbroken = false;
    try {
      isJailbroken = await FlutterJailbreakDetection.jailbroken;
    } catch (e) {
      debugPrint('Failed to check jailbreak: $e');
    }

    bool isVpnActive = false;
    try {
      final interfaces = await NetworkInterface.list(includeLoopback: false, type: InternetAddressType.any);
      isVpnActive = interfaces.any((i) => 
        i.name.toLowerCase().contains('tun') || 
        i.name.toLowerCase().contains('ppp') || 
        i.name.toLowerCase().contains('tap')
      );
    } catch (e) {
      debugPrint('Failed to check VPN: $e');
    }

    final ping = {
      'jobId': _currentJobId,
      'lat': position.latitude,
      'long': position.longitude,
      'accuracy': position.accuracy,
      'speed': position.speed,
      'batteryLevel': batteryLevel / 100.0,
      'activityType': activityType,
      'isTampered': position.isMocked, // using isMocked from Geolocator as a basic tamper check
      'isJailbroken': isJailbroken,
      'isVpnActive': isVpnActive,
      'timestamp': DateTime.now().toIso8601String(),
    };

    if (_boxInitialized) {
      final box = Hive.box(_pingsBoxName);
      final List<dynamic> queue = box.get('queue') != null ? json.decode(box.get('queue')) : [];
      queue.add(ping);
      await box.put('queue', json.encode(queue));
    }

    // Check geo-fence compliance
    if (_isGeoFenceActive && _outletLat != null && _outletLng != null && _geoFenceRadius != null) {
      final distance = _haversineDistance(
        position.latitude,
        position.longitude,
        _outletLat!,
        _outletLng!,
      );

      if (distance <= _geoFenceRadius! && !_hasBreachedGeoFence) {
        _hasBreachedGeoFence = true;
        _onGeoFenceBreach?.call(distance, _geoFenceRadius!);
        
        // Emit Local Notification for Biometric Check-In
        const androidDetails = AndroidNotificationDetails(
          'geofence_channel',
          'Geofence Alerts',
          channelDescription: 'Notifications for arrival at job sites',
          importance: Importance.max,
          priority: Priority.high,
          ticker: 'ticker'
        );
        const notificationDetails = NotificationDetails(android: androidDetails, iOS: DarwinNotificationDetails());
        
        await _notificationsPlugin.show(
          id: 0,
          title: 'Arrived at Site',
          body: 'You have entered the job site. Tap to verify identity and check in.',
          notificationDetails: notificationDetails,
          payload: 'geofence_breach_$_currentJobId'
        );
      } else if (distance > _geoFenceRadius!) {
        _hasBreachedGeoFence = false;
      }
    }
  }

  /// Sync the locally queued pings to the backend
  Future<void> _syncQueueToServer() async {
    if (!_boxInitialized) return;
    
    final box = Hive.box(_pingsBoxName);
    final String? queueStr = box.get('queue');
    if (queueStr == null) return;
    
    final List<dynamic> pingsToSync = json.decode(queueStr);
    if (pingsToSync.isEmpty) return;

    final result = await Connectivity().checkConnectivity();
    final isOnline = result.isNotEmpty && !result.every((r) => r == ConnectivityResult.none);
    if (!isOnline) return;

    try {
      final token = await _apiService.getToken();
      if (token == null) return;
      
      final Map<String, dynamic> decodedToken = json.decode(
        utf8.decode(base64.decode(base64.normalize(token.split('.')[1])))
      );
      final techId = decodedToken['id'];

      // Clear current queue safely
      await box.put('queue', json.encode([]));

      final response = await http.post(
        Uri.parse('${ApiService.baseUrl}/location/sync'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({
          'technicianId': techId,
          'pings': pingsToSync,
        }),
      );

      if (response.statusCode != 200) {
        // If failed, merge them back to the queue
        final String? currentQueueStr = box.get('queue');
        final List<dynamic> currentQueue = currentQueueStr != null ? json.decode(currentQueueStr) : [];
        currentQueue.insertAll(0, pingsToSync);
        await box.put('queue', json.encode(currentQueue));
      }
    } catch (e) {
      debugPrint('Location sync error: $e');
      final String? currentQueueStr = box.get('queue');
      final List<dynamic> currentQueue = currentQueueStr != null ? json.decode(currentQueueStr) : [];
      currentQueue.insertAll(0, pingsToSync);
      await box.put('queue', json.encode(currentQueue));
    }
  }
}
