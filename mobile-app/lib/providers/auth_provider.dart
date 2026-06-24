import 'package:flutter/material.dart';
import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService();
  final FlutterSecureStorage _secureStorage = const FlutterSecureStorage();
  
  bool _isLoading = false;
  String? _error;
  Map<String, dynamic>? _user;

  bool get isLoading => _isLoading;
  String? get error => _error;
  Map<String, dynamic>? get user => _user;
  bool get isAuthenticated => _user != null;

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final response = await _apiService.login(email, password);
      _user = response['user'];
      
      // Store refresh token if provided
      if (response['refreshToken'] != null) {
        await _secureStorage.write(key: 'refresh_token', value: response['refreshToken']);
      }

      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString().replaceAll('Exception: ', '');
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    await _apiService.deleteToken();
    await _secureStorage.delete(key: 'refresh_token');
    _user = null;
    notifyListeners();
  }

  void updateUserLocally(Map<String, dynamic> updatedUser) {
    if (_user != null) {
      _user = {..._user!, ...updatedUser};
      notifyListeners();
    }
  }

  /// Validate token and fetch real user data from /api/mobile/auth/me.
  /// Falls back to refresh token if access token is expired.
  Future<bool> checkAuth() async {
    final token = await _apiService.getToken();
    if (token == null) return false;

    try {
      final response = await http.get(
        Uri.parse('${ApiService.baseUrl}/auth/me'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        _user = data['user'];
        notifyListeners();
        return true;
      } else if (response.statusCode == 401) {
        // Try refresh token
        final refreshed = await _refreshToken();
        if (refreshed) {
          return checkAuth(); // Retry with new token
        }
        return false;
      }
      return false;
    } catch (e) {
      // Network error — try using cached user data
      return _user != null;
    }
  }

  /// Attempt to refresh the access token using the stored refresh token.
  Future<bool> _refreshToken() async {
    final refreshToken = await _secureStorage.read(key: 'refresh_token');
    if (refreshToken == null) return false;

    try {
      final response = await http.post(
        Uri.parse('${ApiService.baseUrl}/auth/refresh'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'refreshToken': refreshToken}),
      );

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        // Store new tokens
        await _apiService.saveToken(data['token']);
        if (data['refreshToken'] != null) {
          await _secureStorage.write(key: 'refresh_token', value: data['refreshToken']);
        }
        return true;
      }
    } catch (e) {
      // Refresh failed
    }
    return false;
  }
}
