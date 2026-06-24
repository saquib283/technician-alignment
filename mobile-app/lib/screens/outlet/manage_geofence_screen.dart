import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:geolocator/geolocator.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';

class ManageGeofenceScreen extends StatefulWidget {
  const ManageGeofenceScreen({super.key});

  @override
  State<ManageGeofenceScreen> createState() => _ManageGeofenceScreenState();
}

class _ManageGeofenceScreenState extends State<ManageGeofenceScreen> {
  final MapController _mapController = MapController();
  bool _isLoading = false;
  LatLng? _currentLocation;
  
  // Modes: 0 = Radius, 1 = Polygon
  int _mode = 0;
  
  // Radius Mode State
  double _radius = 50.0;
  
  // Polygon Mode State
  final List<LatLng> _polygonPoints = [];
  bool _isRecordingPerimeter = false;

  @override
  void initState() {
    super.initState();
    _fetchCurrentLocation();
  }

  Future<void> _fetchCurrentLocation() async {
    setState(() => _isLoading = true);
    try {
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          throw Exception('Location permissions are denied');
        }
      }

      if (permission == LocationPermission.deniedForever) {
        throw Exception('Location permissions are permanently denied, we cannot request permissions.');
      }

      Position position = await Geolocator.getCurrentPosition();
      setState(() {
        _currentLocation = LatLng(position.latitude, position.longitude);
        _isLoading = false;
      });
      _mapController.move(_currentLocation!, 18.0);
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, e.toString());
      }
    }
  }

  Future<void> _saveGeofence() async {
    if (_currentLocation == null) return;
    
    setState(() => _isLoading = true);
    try {
      final api = ApiService();
      
      List<dynamic>? polygonJson;
      if (_mode == 1 && _polygonPoints.length > 2) {
        polygonJson = _polygonPoints.map((p) => [p.latitude, p.longitude]).toList();
      }

      await api.updateOutletGeofence(
        lat: _currentLocation!.latitude,
        lng: _currentLocation!.longitude,
        radius: _mode == 0 ? _radius.toInt() : null,
        polygon: polygonJson,
      );

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Geofence sent for verification!'), backgroundColor: Colors.green),
        );
        Navigator.pop(context, true);
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, e.toString());
      }
    }
  }

  @override
  Widget build(BuildContext context) {

    return Scaffold(
      appBar: AppBar(
        title: const Text('Setup Geofence'),
        actions: [
          IconButton(
            icon: const Icon(Icons.my_location),
            onPressed: _fetchCurrentLocation,
          ),
        ],
      ),
      body: Stack(
        children: [
          FlutterMap(
            mapController: _mapController,
            options: MapOptions(
              initialCenter: _currentLocation ?? const LatLng(28.6139, 77.2090),
              initialZoom: 18.0,
              onTap: (tapPosition, point) {
                if (_mode == 1 && _isRecordingPerimeter) {
                  setState(() {
                    _polygonPoints.add(point);
                  });
                }
              },
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.mysteryrooms.technician_alignment',
              ),
              if (_currentLocation != null)
                MarkerLayer(
                  markers: [
                    Marker(
                      point: _currentLocation!,
                      width: 40,
                      height: 40,
                      child: const Icon(Icons.location_on, color: Colors.red, size: 40),
                    ),
                  ],
                ),
              if (_mode == 0 && _currentLocation != null)
                CircleLayer(
                  circles: [
                    CircleMarker(
                      point: _currentLocation!,
                      color: Colors.blue.withAlpha(50),
                      borderColor: Colors.blue,
                      borderStrokeWidth: 2,
                      useRadiusInMeter: true,
                      radius: _radius,
                    ),
                  ],
                ),
              if (_mode == 1 && _polygonPoints.isNotEmpty)
                PolygonLayer(
                  polygons: [
                    Polygon<Object>(
                      points: _polygonPoints,
                      color: Colors.green.withAlpha(50),
                      borderColor: Colors.green,
                      borderStrokeWidth: 2,
                    ),
                  ],
                ),
              if (_mode == 1 && _polygonPoints.isNotEmpty)
                MarkerLayer(
                  markers: _polygonPoints.map((p) => Marker(
                    point: p,
                    width: 10,
                    height: 10,
                    child: Container(
                      decoration: const BoxDecoration(
                        color: Colors.green,
                        shape: BoxShape.circle,
                      ),
                    ),
                  )).toList(),
                )
            ],
          ),
          
          if (_isLoading)
            const Center(child: CircularProgressIndicator()),

          // Bottom Controls
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: Theme.of(context).scaffoldBackgroundColor,
                borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
                boxShadow: [
                  BoxShadow(color: Colors.black.withAlpha(20), blurRadius: 10, offset: const Offset(0, -2))
                ]
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Mode Switcher
                  SegmentedButton<int>(
                    segments: const [
                      ButtonSegment(value: 0, label: Text('Radius (Circle)'), icon: Icon(Icons.radio_button_unchecked)),
                      ButtonSegment(value: 1, label: Text('Perimeter (Polygon)'), icon: Icon(Icons.polyline)),
                    ],
                    selected: {_mode},
                    onSelectionChanged: (Set<int> newSelection) {
                      setState(() {
                        _mode = newSelection.first;
                      });
                    },
                  ),
                  const SizedBox(height: 24),
                  
                  if (_mode == 0) ...[
                    Text('Adjust Radius: ${_radius.toInt()} meters', style: const TextStyle(fontWeight: FontWeight.bold)),
                    Slider(
                      value: _radius,
                      min: 10,
                      max: 500,
                      divisions: 49,
                      label: '${_radius.toInt()}m',
                      onChanged: (val) {
                        setState(() => _radius = val);
                      },
                    ),
                  ] else ...[
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () {
                              setState(() {
                                _isRecordingPerimeter = !_isRecordingPerimeter;
                                if (_isRecordingPerimeter) {
                                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Tap on the map to drop points for the perimeter.')));
                                }
                              });
                            },
                            icon: Icon(_isRecordingPerimeter ? Icons.stop : Icons.play_arrow),
                            label: Text(_isRecordingPerimeter ? 'Stop Drawing' : 'Start Drawing'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: _isRecordingPerimeter ? Colors.red.withAlpha(20) : null,
                              foregroundColor: _isRecordingPerimeter ? Colors.red : null,
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          onPressed: () {
                            setState(() {
                              _polygonPoints.clear();
                              _isRecordingPerimeter = false;
                            });
                          },
                          icon: const Icon(Icons.clear),
                          tooltip: 'Clear Polygon',
                        )
                      ],
                    ),
                  ],

                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _isLoading ? null : _saveGeofence,
                      style: FilledButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text('Save & Request Verification'),
                    ),
                  ),
                ],
              ),
            ),
          )
        ],
      ),
    );
  }
}
