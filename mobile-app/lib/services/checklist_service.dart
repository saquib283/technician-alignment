import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:technician_alignment/services/api_service.dart';

class ChecklistService {
  final ApiService _apiService = ApiService();

  Future<Map<String, dynamic>> getChecklist(String jobId) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final url = '${ApiService.baseUrl}/jobs/$jobId/checklist';

    final response = await http.get(
      Uri.parse(url),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
    );

    if (response.statusCode == 200) {
      return json.decode(response.body);
    } else {
      throw Exception('Failed to load checklist: ${response.body}');
    }
  }

  Future<void> submitResponse(String jobId, String checklistItemId, {String? value, String status = 'completed', String? mediaUrl}) async {
    final token = await _apiService.getToken();
    if (token == null) throw Exception('Not authenticated');

    final response = await http.post(
      Uri.parse('${ApiService.baseUrl}/jobs/$jobId/checklist'),
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer $token',
      },
      body: json.encode({
        'checklistItemId': checklistItemId,
        'value': value,
        'status': status,
        'mediaUrl': mediaUrl,
      }),
    );

    if (response.statusCode != 200) {
      throw Exception('Failed to submit checklist response: ${response.body}');
    }
  }
}
