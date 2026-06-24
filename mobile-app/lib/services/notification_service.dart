import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:technician_alignment/services/api_service.dart';

/// Handles fetching and managing notifications from the server.
class NotificationService {
  final ApiService _apiService = ApiService();

  /// Fetch notifications with optional filters.
  Future<Map<String, dynamic>> getNotifications({
    bool unreadOnly = false,
    int skip = 0,
    int take = 20,
  }) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final queryParams = {
      'unreadOnly': unreadOnly.toString(),
      'skip': skip.toString(),
      'take': take.toString(),
    };

    final uri = Uri.parse('${ApiService.baseUrl}/notifications')
        .replace(queryParameters: queryParams);

    final response = await http.get(
      uri,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load notifications');
    }
  }

  /// Get unread notification count.
  Future<int> getUnreadCount() async {
    final result = await getNotifications(unreadOnly: true, take: 0);
    return result['unreadCount'] ?? 0;
  }

  /// Mark specific notifications as read.
  Future<void> markAsRead(List<String> notificationIds) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    await http.patch(
      Uri.parse('${ApiService.baseUrl}/notifications'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: json.encode({'notificationIds': notificationIds}),
    );
  }

  /// Mark all notifications as read.
  Future<void> markAllAsRead() async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    await http.patch(
      Uri.parse('${ApiService.baseUrl}/notifications'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: json.encode({}),
    );
  }
}
