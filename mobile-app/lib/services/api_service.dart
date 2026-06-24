import 'dart:convert';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static String? _customBaseUrl;

  static Future<void> loadBaseUrl() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      _customBaseUrl = prefs.getString('custom_base_url');
    } catch (_) {}
  }

  static Future<void> setCustomBaseUrl(String? url) async {
    _customBaseUrl = url;
    final prefs = await SharedPreferences.getInstance();
    if (url == null) {
      await prefs.remove('custom_base_url');
    } else {
      await prefs.setString('custom_base_url', url);
    }
  }

  static String get baseUrl {
    String url = _customBaseUrl ?? (kIsWeb ? 'http://localhost:3000/api/mobile' : 'http://192.168.1.31:3000/api/mobile');
    
    // Auto-fix missing http://
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'http://$url';
    }
    
    if (url.endsWith('/')) {
      url = url.substring(0, url.length - 1);
    }
    
    // Auto-fix missing /api/mobile
    if (!url.endsWith('/api/mobile')) {
      url = '$url/api/mobile';
    }
    
    // Ensure port 3000 is present if it's a local IP and doesn't specify a port
    // e.g., http://192.168.1.5/api/mobile -> http://192.168.1.5:3000/api/mobile
    if (url.contains(RegExp(r'^https?://[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+/'))) {
      url = url.replaceFirst('/', ':3000/', url.indexOf('://') + 3);
    }

    return url;
  }

  final _storage = const FlutterSecureStorage();

  Future<String?> getToken() async {
    return await _storage.read(key: 'jwt_token');
  }

  Future<void> saveToken(String token) async {
    await _storage.write(key: 'jwt_token', value: token);
  }

  Future<void> deleteToken() async {
    await _storage.delete(key: 'jwt_token');
  }

  Future<Map<String, String>> _getHeaders() async {
    final token = await getToken();
    final prefs = await SharedPreferences.getInstance();
    final lang = prefs.getString('languageCode') ?? 'en';
    
    return {
      'Content-Type': 'application/json',
      'Accept-Language': lang,
      if (token != null) 'Authorization': 'Bearer $token',
    };
  }


  Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/auth/login'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'email': email,
        'password': password,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      await saveToken(data['token']);
      return data;
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Login failed';
      throw Exception(error);
    }
  }

  Future<String> translateText(String text, String targetLang) async {
    final response = await http.post(
      Uri.parse('$baseUrl/translate'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'text': text,
        'targetLang': targetLang,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['translatedText'] ?? text;
    } else {
      throw Exception('Failed to translate text');
    }
  }

  Future<List<String>> translateTexts(List<String> texts, String targetLang) async {
    final response = await http.post(
      Uri.parse('$baseUrl/translate'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'texts': texts,
        'targetLang': targetLang,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      final list = data['translatedTexts'];
      if (list != null && list is List) {
        return list.map((e) => e.toString()).toList();
      }
      return texts;
    } else {
      throw Exception('Failed to translate texts');
    }
  }

  Future<String?> fetchTTSAudio(String text, String lang) async {
    final response = await http.post(
      Uri.parse('$baseUrl/tts'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'text': text,
        'lang': lang,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['audioBase64'];
    } else {
      throw Exception('Failed to fetch TTS audio');
    }
  }

  Future<String> refineSpeechText(String text) async {
    final response = await http.post(
      Uri.parse('$baseUrl/stt-refine'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'text': text,
      }),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['refinedText'] ?? text;
    } else {
      throw Exception('Failed to refine speech text');
    }
  }

  Future<Map<String, dynamic>> getAttendanceStatus() async {
    final response = await http.get(
      Uri.parse('$baseUrl/attendance/status'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to get attendance status');
    }
  }

  Future<Map<String, dynamic>> punchAttendance({
    required String imageBase64,
    required double lat,
    required double lng,
    required String type,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/attendance/punch'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'imageBase64': imageBase64,
        'lat': lat,
        'lng': lng,
        'type': type,
      }),
    );

    final data = jsonDecode(response.body);
    if (response.statusCode == 200) {
      return data;
    } else {
      throw Exception(data['error'] ?? 'Failed to punch');
    }
  }

  Future<List<dynamic>> getAssignedJobs() async {
    final response = await http.get(
      Uri.parse('$baseUrl/jobs'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      try {
        final data = jsonDecode(response.body);
        return data['jobs'] ?? [];
      } catch (e) {
        throw Exception('Invalid JSON response from server');
      }
    } else {
      try {
        final error = jsonDecode(response.body)['error'] ?? 'Failed to load jobs';
        throw Exception(error);
      } catch (e) {
        throw Exception('Server error: ${response.statusCode}');
      }
    }
  }

  Future<Map<String, dynamic>> getTechnicianAnalytics(String technicianId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/users/$technicianId/analytics'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      try {
        return jsonDecode(response.body);
      } catch (e) {
        throw Exception('Invalid JSON response from server');
      }
    } else {
      try {
        final error = jsonDecode(response.body)['error'] ?? 'Failed to load analytics';
        throw Exception(error);
      } catch (e) {
        throw Exception('Server error: ${response.statusCode}');
      }
    }
  }

  Future<void> updateJobStatus(String jobId, String status, {double? lat, double? lng, String? otp, String? reason, String? overdueReason}) async {
    final response = await http.patch(
      Uri.parse('$baseUrl/jobs/$jobId/status'),
      headers: await _getHeaders(),
      body: jsonEncode(<String, dynamic>{
        'status': status,
        'lat': lat,
        'lng': lng,
        'otp': otp,
        'reason': reason,
        'overdueReason': overdueReason,
      }..removeWhere((k, v) => v == null)),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to update status';
      throw Exception(error);
    }
  }

  Future<void> addManualTimeEntry(String jobId, DateTime startTime, int durationMins, String remarks) async {
    final response = await http.post(
      Uri.parse('$baseUrl/jobs/$jobId/time-entry'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'startTime': startTime.toIso8601String(),
        'durationMins': durationMins,
        'remarks': remarks,
      }),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to add time entry';
      throw Exception(error);
    }
  }

  Future<void> updateLocation(double lat, double lng) async {
    final response = await http.post(
      Uri.parse('$baseUrl/location'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'lat': lat,
        'lng': lng,
      }),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to update location';
      throw Exception(error);
    }
  }

  Future<String> uploadJobPhoto(String jobId, String imagePath) async {
    final token = await getToken();
    var request = http.MultipartRequest('POST', Uri.parse('$baseUrl/jobs/$jobId/photos'));
    
    if (token != null) {
      request.headers['Authorization'] = 'Bearer $token';
    }

    request.files.add(await http.MultipartFile.fromPath('file', imagePath));

    var streamedResponse = await request.send();
    var response = await http.Response.fromStream(streamedResponse);

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['asset']['url'];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to upload photo';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> submitJobUpdate(
    String jobId,
    String title,
    String content,
    List<String> filePaths,
  ) async {
    final token = await getToken();
    var request = http.MultipartRequest('POST', Uri.parse('$baseUrl/jobs/$jobId/update'));
    
    if (token != null) {
      request.headers['Authorization'] = 'Bearer $token';
    }

    request.fields['title'] = title;
    request.fields['content'] = content;
    request.fields['source_app'] = 'Technician Mobile App';

    for (var path in filePaths) {
      request.files.add(await http.MultipartFile.fromPath('files', path));
    }

    var streamedResponse = await request.send();
    var response = await http.Response.fromStream(streamedResponse);

    if (response.statusCode == 200 || response.statusCode == 201) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to submit update';
      throw Exception(error);
    }
  }

  Future<List<dynamic>> getOutletJobs() async {
    final response = await http.get(
      Uri.parse('$baseUrl/jobs'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      try {
        final data = jsonDecode(response.body);
        return data['jobs'] ?? [];
      } catch (e) {
        throw Exception('Invalid JSON response from server');
      }
    } else {
      try {
        final error = jsonDecode(response.body)['error'] ?? 'Failed to load outlet jobs';
        throw Exception(error);
      } catch (e) {
        throw Exception('Server error: ${response.statusCode}');
      }
    }
  }

  Future<void> updateOutletGeofence({
    double? lat,
    double? lng,
    int? radius,
    List<dynamic>? polygon,
  }) async {
    final response = await http.put(
      Uri.parse('$baseUrl/outlets/geofence'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'lat': lat,
        'lng': lng,
        'radius': radius,
        'polygon': polygon,
      }..removeWhere((_, v) => v == null)),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to update geofence';
      throw Exception(error);
    }
  }

  Future<List<dynamic>> getJobTypes() async {
    final response = await http.get(
      Uri.parse('$baseUrl/job-types'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['jobTypes'] ?? [];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load job types';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> createExternalJob({
    required String jobTypeId,
    required String description,
    required String priority,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/jobs/external'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'jobTypeId': jobTypeId,
        'description': description,
        'priority': priority,
      }),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to create job';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> getTickets({String? status, String? priority, String? search}) async {
    final Map<String, String> queryParams = {};
    if (status != null && status != 'all') queryParams['status'] = status;
    if (priority != null && priority != 'all') queryParams['priority'] = priority;
    if (search != null && search.trim().isNotEmpty) queryParams['search'] = search.trim();
    
    final uri = Uri.parse('$baseUrl/tickets').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );
    final response = await http.get(uri, headers: await _getHeaders());

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to fetch tickets';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> updateProfile(Map<String, String> data, {String? imagePath}) async {
    final uri = Uri.parse('$baseUrl/profile');
    final request = http.MultipartRequest('PUT', uri);
    
    final token = await getToken();
    if (token != null) {
      request.headers['Authorization'] = 'Bearer $token';
    }
    
    data.forEach((key, value) {
      request.fields[key] = value;
    });

    if (imagePath != null) {
      request.files.add(await http.MultipartFile.fromPath('photo', imagePath));
    }

    final response = await request.send();
    final responseData = await response.stream.bytesToString();
    
    if (response.statusCode == 200) {
      return jsonDecode(responseData);
    } else {
      final error = jsonDecode(responseData)['error'] ?? 'Failed to update profile';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> getTechnicianStats() async {
    final response = await http.get(
      Uri.parse('$baseUrl/profile/stats'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body)['stats'];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to fetch technician stats';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> getTimesheet({int? month, int? year}) async {
    final Map<String, String> queryParams = {};
    if (month != null) queryParams['month'] = month.toString();
    if (year != null) queryParams['year'] = year.toString();

    final uri = Uri.parse('$baseUrl/timesheet').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );

    final response = await http.get(uri, headers: await _getHeaders());

    if (response.statusCode == 200) {
      return jsonDecode(response.body)['timesheet'];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to fetch timesheet';
      throw Exception(error);
    }
  }

  Future<void> changePassword(String currentPassword, String newPassword) async {
    final response = await http.put(
      Uri.parse('$baseUrl/profile/password'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      }),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to update password';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> getJobById(String jobId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/jobs/$jobId'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load job details';
      throw Exception(error);
    }
  }

  Future<void> resendOtp(String jobId) async {
    final response = await http.post(
      Uri.parse('$baseUrl/jobs/$jobId/otp'),
      headers: await _getHeaders(),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to resend OTP';
      throw Exception(error);
    }
  }


  // ── Administrative Features ──────────────────────────────────

  Future<List<dynamic>> getUsers({
    String? role, 
    String? search, 
    bool? technicians,
    String? skillJobTypeId,
    DateTime? scheduledStart,
    DateTime? scheduledEnd,
  }) async {
    final Map<String, String> queryParams = {};
    if (role != null) queryParams['role'] = role;
    if (search != null) queryParams['search'] = search;
    if (technicians != null) queryParams['technicians'] = technicians.toString();
    if (skillJobTypeId != null) queryParams['skillJobTypeId'] = skillJobTypeId;
    if (scheduledStart != null) queryParams['scheduledStart'] = scheduledStart.toIso8601String();
    if (scheduledEnd != null) queryParams['scheduledEnd'] = scheduledEnd.toIso8601String();

    final uri = Uri.parse('$baseUrl/users').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );
    final response = await http.get(uri, headers: await _getHeaders());

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['users'] ?? [];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load users';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> createUser({
    required String name,
    required String email,
    required String phone,
    required String password,
    required String role,
    String? outletId,
    String? employeeId,
    double? homeBaseLat,
    double? homeBaseLong,
    List<String>? skillIds,
    List<String>? scopedOutletIds,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/users'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'name': name,
        'email': email,
        'phone': phone,
        'password': password,
        'role': role,
        'outletId': outletId,
        'employeeId': employeeId,
        'homeBaseLat': homeBaseLat,
        'homeBaseLong': homeBaseLong,
        'skillJobTypeIds': skillIds,
        'scopedOutletIds': scopedOutletIds,
      }..removeWhere((_, v) => v == null)),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to create user';
      throw Exception(error);
    }
  }

  Future<List<dynamic>> getOutlets() async {
    final response = await http.get(
      Uri.parse('$baseUrl/outlets'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['outlets'] ?? [];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load outlets';
      throw Exception(error);
    }
  }


  Future<void> reassignJob(
    String jobId, {
    String? technicianId,
    DateTime? scheduledStart,
    DateTime? scheduledEnd,
    String? priority,
    String? description,
  }) async {
    final response = await http.patch(
      Uri.parse('$baseUrl/jobs/$jobId/assign'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'technicianId': technicianId,
        'scheduledStart': scheduledStart?.toIso8601String(),
        'scheduledEnd': scheduledEnd?.toIso8601String(),
        'priority': priority,
        'description': description,
      }..removeWhere((_, v) => v == null)),
    );

    if (response.statusCode != 200) {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to update job assignment';
      throw Exception(error);
    }
  }

  Future<List<dynamic>> getTechnicianLocations() async {
    final response = await http.get(
      Uri.parse('$baseUrl/location'),
      headers: await _getHeaders(),
    );

    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['technicians'] ?? [];
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load technician locations';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> createJob({
    required String outletId,
    required String jobTypeId,
    required String description,
    required String priority,
    bool? isExternal,
    String? technicianId,
    DateTime? scheduledStart,
    DateTime? scheduledEnd,
    int? externalTicketId,
    String? externalTicketNo,
    Map<String, dynamic>? externalTicketData,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/jobs'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'outletId': outletId,
        'jobTypeId': jobTypeId,
        'description': description,
        'priority': priority,
        'isExternal': isExternal ?? false,
        'technicianId': technicianId,
        'scheduledStart': scheduledStart?.toIso8601String(),
        'scheduledEnd': scheduledEnd?.toIso8601String(),
        'externalTicketId': externalTicketId,
        'externalTicketNo': externalTicketNo,
        'externalTicketData': externalTicketData,
      }..removeWhere((_, v) => v == null)),
    );

    if (response.statusCode == 201 || response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to create job';
      throw Exception(error);
    }
  }


  Future<Map<String, dynamic>> createTicket({
    required String title,
    required String description,
    int priority = 2,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/tickets'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'title': title,
        'description': description,
        'priority': priority,
      }),
    );
    if (response.statusCode == 201 || response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to create ticket';
      throw Exception(error);
    }
  }
  Future<List<dynamic>> getConversations() async {
    final response = await http.get(
      Uri.parse('$baseUrl/messages/conversations'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load conversations';
      throw Exception(error);
    }
  }

  Future<List<dynamic>> getMessages(String conversationId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/messages/$conversationId'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to load messages';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> sendMessage(String conversationId, String content, {String messageType = 'Text'}) async {
    final response = await http.post(
      Uri.parse('$baseUrl/messages/$conversationId'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'content': content,
        'messageType': messageType,
      }),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to send message';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> createConversation({required String type, String? targetUserId, String? jobId, String? title}) async {
    final response = await http.post(
      Uri.parse('$baseUrl/messages/conversations'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'type': type,
        'targetUserId': targetUserId,
        'jobId': jobId,
        'title': title,
      }),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to create conversation';
      throw Exception(error);
    }
  }
  Future<Map<String, dynamic>> getExpenses({String? jobId}) async {
    final Map<String, String> queryParams = {};
    if (jobId != null) queryParams['jobId'] = jobId;
    
    final uri = Uri.parse('$baseUrl/expenses').replace(
      queryParameters: queryParams.isNotEmpty ? queryParams : null,
    );
    final response = await http.get(uri, headers: await _getHeaders());

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to fetch expenses';
      throw Exception(error);
    }
  }

  Future<Map<String, dynamic>> submitExpense(Map<String, dynamic> data) async {
    final response = await http.post(
      Uri.parse('$baseUrl/expenses'),
      headers: await _getHeaders(),
      body: jsonEncode(data),
    );

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body)['error'] ?? 'Failed to submit expense';
      throw Exception(error);
    }
  }

  // ATTENDANCE & LEAVE APIs
  
  Future<Map<String, dynamic>> getAttendanceCalendar(String month, {String? userId}) async {
    String url = '$baseUrl/attendance/calendar?month=$month';
    if (userId != null) {
      url += '&userId=$userId';
    }
    final response = await http.get(
      Uri.parse(url),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch attendance calendar: ${response.body}');
    }
  }

  Future<void> applyLeave({
    required String type,
    required DateTime startDate,
    required DateTime endDate,
    required String reason,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/attendance/leave'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'type': type,
        'startDate': startDate.toIso8601String(),
        'endDate': endDate.toIso8601String(),
        'reason': reason,
      }),
    );
    if (response.statusCode != 200) {
      throw Exception('Failed to apply for leave: ${response.body}');
    }
  }

  Future<void> requestRegularisation({
    required DateTime date,
    DateTime? requestedPunchInAt,
    DateTime? requestedPunchOutAt,
    required String reason,
  }) async {
    final response = await http.post(
      Uri.parse('$baseUrl/attendance/regularise'),
      headers: await _getHeaders(),
      body: jsonEncode({
        'date': date.toIso8601String(),
        'requestedPunchInAt': requestedPunchInAt?.toIso8601String(),
        'requestedPunchOutAt': requestedPunchOutAt?.toIso8601String(),
        'reason': reason,
      }),
    );
    if (response.statusCode != 200) {
      throw Exception('Failed to request regularisation: ${response.body}');
    }
  }

  // ADMIN ATTENDANCE APIs

  Future<List<dynamic>> getAdminAttendanceData(String month) async {
    final response = await http.get(
      Uri.parse('$baseUrl/attendance/admin?month=$month'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch admin attendance data: ${response.body}');
    }
  }

  Future<void> actionLeaveRequest(String id, String status) async {
    final response = await http.put(
      Uri.parse('$baseUrl/attendance/admin/leave/$id'),
      headers: await _getHeaders(),
      body: jsonEncode({ 'status': status }),
    );
    if (response.statusCode != 200) {
      throw Exception('Failed to action leave request: ${response.body}');
    }
  }

  Future<void> actionRegularisationRequest(String id, String status) async {
    final response = await http.put(
      Uri.parse('$baseUrl/attendance/admin/regularise/$id'),
      headers: await _getHeaders(),
      body: jsonEncode({ 'status': status }),
    );
    if (response.statusCode != 200) {
      throw Exception('Failed to action regularisation request: ${response.body}');
    }
  }

  // VENDOR & AMC APIs
  Future<List<dynamic>> getVendors() async {
    final response = await http.get(
      Uri.parse('$baseUrl/vendors'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body)['vendors'];
    } else {
      throw Exception('Failed to fetch vendors');
    }
  }

  Future<Map<String, dynamic>> createVendor(Map<String, dynamic> data) async {
    final response = await http.post(
      Uri.parse('$baseUrl/vendors'),
      headers: await _getHeaders(),
      body: jsonEncode(data),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to create vendor');
    }
  }

  Future<List<dynamic>> getAmcs() async {
    final response = await http.get(
      Uri.parse('$baseUrl/amc'),
      headers: await _getHeaders(),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body)['amcs'];
    } else {
      throw Exception('Failed to fetch AMCs');
    }
  }

  Future<Map<String, dynamic>> createAmc(Map<String, dynamic> data) async {
    final response = await http.post(
      Uri.parse('$baseUrl/amc'),
      headers: await _getHeaders(),
      body: jsonEncode(data),
    );
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to create AMC contract');
    }
  }

  Future<Map<String, dynamic>> getTechnicianTimeline(String techId, String startDate, String endDate) async {
    final Map<String, String> queryParams = {
      'techId': techId,
      'startDate': startDate,
      'endDate': endDate,
    };
    final uri = Uri.parse('$baseUrl/tracking/timeline').replace(
      queryParameters: queryParams,
    );
    final response = await http.get(uri, headers: await _getHeaders());

    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch technician timeline');
    }
  }
}
