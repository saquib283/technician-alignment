import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/services/offline_service.dart';

class JobRepository {
  final ApiService _apiService;
  final OfflineService _offlineService;

  JobRepository(this._apiService, this._offlineService);

  Future<List<dynamic>> getAssignedJobs() async {
    try {
      final jobs = await _apiService.getAssignedJobs();
      // Cache jobs locally
      await _offlineService.cacheJobs(jobs);
      return jobs;
    } catch (e) {
      // If network fails, return cached jobs
      final cachedJobs = _offlineService.getCachedJobs();
      if (cachedJobs != null && cachedJobs.isNotEmpty) {
        return cachedJobs;
      }
      rethrow;
    }
  }

  Future<Map<String, dynamic>> getJobById(String jobId) async {
    try {
      return await _apiService.getJobById(jobId);
    } catch (e) {
      // In offline mode, find from cache
      final cachedJobs = _offlineService.getCachedJobs();
      if (cachedJobs != null) {
        final job = cachedJobs.firstWhere((j) => j['id'] == jobId, orElse: () => null);
        if (job != null) return job;
      }
      rethrow;
    }
  }

  Future<void> updateJobStatus(String jobId, String status, {double? lat, double? lng, String? otp}) async {
    try {
      await _apiService.updateJobStatus(jobId, status, lat: lat, lng: lng, otp: otp);
    } catch (e) {
      // If offline, queue the update
      await _offlineService.queueStatusUpdate(jobId, status, lat: lat, lng: lng, otp: otp);
      throw Exception('Network unavailable. Action queued offline.');
    }
  }

  Future<String> uploadJobPhoto(String jobId, String imagePath) async {
    return await _apiService.uploadJobPhoto(jobId, imagePath);
  }

  Future<Map<String, dynamic>> submitJobUpdate(
    String jobId,
    String title,
    String content,
    List<String> filePaths,
  ) async {
    return await _apiService.submitJobUpdate(jobId, title, content, filePaths);
  }
}
