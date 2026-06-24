import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:technician_alignment/services/api_service.dart';

/// Handles daily punch-in/out and punch status queries.
class PunchService {
  final ApiService _apiService = ApiService();

  /// Punch in with current location.
  Future<Map<String, dynamic>> punchIn(double lat, double lng, {String? overrideReason, String? overridePhoto, bool faceVerified = false, double? faceConfidence}) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final response = await http.post(
      Uri.parse('${ApiService.baseUrl}/punch'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: json.encode({
        'lat': lat.toString(),
        'lng': lng.toString(),
        'overrideReason': overrideReason,
        'overridePhoto': overridePhoto,
        'faceVerified': faceVerified,
        'faceConfidence': faceConfidence?.toString(),
      }),
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      final error = json.decode(response.body);
      throw Exception(error['error'] ?? 'Failed to punch in');
    }
  }

  /// Punch out with current location.
  Future<Map<String, dynamic>> punchOut(double lat, double lng, {String? overrideReason, String? overridePhoto, bool faceVerified = false, double? faceConfidence}) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final response = await http.patch(
      Uri.parse('${ApiService.baseUrl}/punch'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: json.encode({
        'lat': lat.toString(),
        'lng': lng.toString(),
        'overrideReason': overrideReason,
        'overridePhoto': overridePhoto,
        'faceVerified': faceVerified,
        'faceConfidence': faceConfidence?.toString(),
      }),
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      final error = json.decode(response.body);
      throw Exception(error['error'] ?? 'Failed to punch out');
    }
  }

  /// Get current punch status for today.
  Future<Map<String, dynamic>> getPunchStatus() async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final response = await http.get(
      Uri.parse('${ApiService.baseUrl}/punch'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to get punch status');
    }
  }
}
