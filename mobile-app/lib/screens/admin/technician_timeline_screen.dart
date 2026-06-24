import 'package:flutter/material.dart';

import 'package:provider/provider.dart';
import '../../services/api_service.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:intl/intl.dart';

class TechnicianTimelineScreen extends StatefulWidget {
  final String technicianId;
  final String technicianName;

  const TechnicianTimelineScreen({
    Key? key,
    required this.technicianId,
    required this.technicianName,
  }) : super(key: key);

  @override
  _TechnicianTimelineScreenState createState() => _TechnicianTimelineScreenState();
}

class _TechnicianTimelineScreenState extends State<TechnicianTimelineScreen> {
  String _rangeType = 'Daily';
  DateTime _startDate = DateTime.now();
  DateTime _endDate = DateTime.now();

  bool _isLoading = false;
  List<dynamic> _pings = [];
  List<dynamic> _jobs = [];
  List<LatLng> _actualRoute = [];
  List<LatLng> _waypoints = [];
  double _actualDistanceKm = 0.0;

  @override
  void initState() {
    super.initState();
    _fetchTimeline();
  }

  Future<void> _fetchTimeline() async {
    setState(() {
      _isLoading = true;
    });

    try {
      final apiService = Provider.of<ApiService>(context, listen: false);
      String sDateStr = '';
      String eDateStr = '';

      if (_rangeType == 'Daily') {
        sDateStr = DateFormat('yyyy-MM-dd').format(_startDate);
        eDateStr = sDateStr;
      } else if (_rangeType == 'Weekly') {
        final int currentDay = _startDate.weekday;
        final DateTime startOfWeek = _startDate.subtract(Duration(days: currentDay - 1));
        final DateTime endOfWeek = startOfWeek.add(const Duration(days: 6));
        sDateStr = DateFormat('yyyy-MM-dd').format(startOfWeek);
        eDateStr = DateFormat('yyyy-MM-dd').format(endOfWeek);
      } else if (_rangeType == 'Monthly') {
        final DateTime startOfMonth = DateTime(_startDate.year, _startDate.month, 1);
        final DateTime endOfMonth = DateTime(_startDate.year, _startDate.month + 1, 0);
        sDateStr = DateFormat('yyyy-MM-dd').format(startOfMonth);
        eDateStr = DateFormat('yyyy-MM-dd').format(endOfMonth);
      } else if (_rangeType == 'Custom') {
        sDateStr = DateFormat('yyyy-MM-dd').format(_startDate);
        eDateStr = DateFormat('yyyy-MM-dd').format(_endDate);
      }

      final data = await apiService.getTechnicianTimeline(
        widget.technicianId,
        '${sDateStr}T00:00:00.000Z',
        '${eDateStr}T23:59:59.999Z',
      );

      if (data['success'] == true) {
        final List<dynamic> pingsData = data['pings'] ?? [];
        final List<dynamic> jobsData = data['jobs'] ?? [];

        final List<LatLng> routePoints = pingsData
            .where((p) => p['lat'] != null && p['long'] != null)
            .map<LatLng>((p) => LatLng(
                  (p['lat'] as num).toDouble(),
                  (p['long'] as num).toDouble(),
                ))
            .toList();
            
        final List<LatLng> waypts = [];
        for (var job in jobsData) {
          if (job['outlet'] != null && job['outlet']['lat'] != null && job['outlet']['long'] != null) {
            waypts.add(LatLng(
              (job['outlet']['lat'] as num).toDouble(),
              (job['outlet']['long'] as num).toDouble(),
            ));
          }
        }

        // Basic Haversine approximation distance
        double distanceKm = 0.0;
        final Distance distanceCalc = const Distance();
        for (int i = 0; i < routePoints.length - 1; i++) {
          distanceKm += distanceCalc.as(LengthUnit.Kilometer, routePoints[i], routePoints[i+1]);
        }

        setState(() {
          _pings = pingsData;
          _jobs = jobsData;
          _actualRoute = routePoints;
          _waypoints = waypts;
          _actualDistanceKm = distanceKm;
        });
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load timeline: $e')),
      );
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _selectStartDate() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: _startDate,
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked != null) {
      setState(() {
        _startDate = picked;
      });
      _fetchTimeline();
    }
  }
  
  Future<void> _selectEndDate() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: _endDate,
      firstDate: _startDate,
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked != null) {
      setState(() {
        _endDate = picked;
      });
      _fetchTimeline();
    }
  }

  Widget _buildMap() {
    if (_actualRoute.isEmpty && _waypoints.isEmpty) {
      return Container(
        color: Colors.grey[200],
        child: const Center(
          child: Text('No location data available for this period.', style: TextStyle(color: Colors.black54)),
        ),
      );
    }

    final bounds = LatLngBounds.fromPoints([..._actualRoute, ..._waypoints]);
    // Safety check for single point
    if (_actualRoute.length == 1 && _waypoints.isEmpty) {
       // single point padding
       bounds.extend(LatLng(bounds.north + 0.01, bounds.east + 0.01));
       bounds.extend(LatLng(bounds.south - 0.01, bounds.west - 0.01));
    }

    return FlutterMap(
      options: MapOptions(
        initialCameraFit: CameraFit.bounds(bounds: bounds, padding: const EdgeInsets.all(32)),
        interactionOptions: const InteractionOptions(flags: InteractiveFlag.all),
      ),
      children: [
        TileLayer(
          urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          userAgentPackageName: 'com.technician.alignment',
        ),
        PolylineLayer(
          polylines: [
            Polyline(
              points: _actualRoute,
              strokeWidth: 4.0,
              color: Colors.blueAccent,
            ),
          ],
        ),
        MarkerLayer(
          markers: [
            if (_actualRoute.isNotEmpty)
              Marker(
                point: _actualRoute.first,
                child: const Icon(Icons.play_circle_fill, color: Colors.green, size: 30),
              ),
            if (_actualRoute.length > 1)
              Marker(
                point: _actualRoute.last,
                child: const Icon(Icons.stop_circle, color: Colors.red, size: 30),
              ),
            ..._waypoints.map((wp) => Marker(
                  point: wp,
                  child: const Icon(Icons.location_on, color: Colors.purple, size: 30),
                )),
          ],
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    List<dynamic> timelineEvents = [..._pings, ..._jobs.expand((j) => (j['events'] as List? ?? []))];
    timelineEvents.sort((a, b) {
      final ta = DateTime.parse(a['recordedAt'] ?? a['timestamp']);
      final tb = DateTime.parse(b['recordedAt'] ?? b['timestamp']);
      return ta.compareTo(tb);
    });

    return Scaffold(
      appBar: AppBar(
        title: Text('${widget.technicianName} Timeline'),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black87,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _fetchTimeline,
          )
        ],
      ),
      backgroundColor: Colors.grey[50],
      body: Column(
        children: [
          // Filter Panel
          Container(
            padding: const EdgeInsets.all(12),
            color: Colors.white,
            child: Column(
              children: [
                Row(
                  children: [
                    const Text('Range: ', style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(width: 8),
                    DropdownButton<String>(
                      value: _rangeType,
                      underline: const SizedBox(),
                      items: ['Daily', 'Weekly', 'Monthly', 'Custom']
                          .map((r) => DropdownMenuItem(value: r, child: Text(r)))
                          .toList(),
                      onChanged: (val) {
                        if (val != null) {
                          setState(() { _rangeType = val; });
                          _fetchTimeline();
                        }
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: _selectStartDate,
                        icon: const Icon(Icons.calendar_today, size: 16),
                        label: Text(DateFormat('MMM dd, yyyy').format(_startDate)),
                      ),
                    ),
                    if (_rangeType == 'Custom') ...[
                      const SizedBox(width: 8),
                      const Text('-'),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _selectEndDate,
                          icon: const Icon(Icons.calendar_today, size: 16),
                          label: Text(DateFormat('MMM dd, yyyy').format(_endDate)),
                        ),
                      ),
                    ]
                  ],
                )
              ],
            ),
          ),
          // Analytics Summary
          if (!_isLoading && _actualDistanceKm > 0)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              width: double.infinity,
              color: Colors.blue.shade50,
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  Column(
                    children: [
                      const Text('Total Distance', style: TextStyle(fontSize: 12, color: Colors.black54)),
                      Text('${_actualDistanceKm.toStringAsFixed(1)} km', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.blue)),
                    ],
                  ),
                  Column(
                    children: [
                      const Text('Jobs Logged', style: TextStyle(fontSize: 12, color: Colors.black54)),
                      Text('${_jobs.length}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.blue)),
                    ],
                  )
                ],
              ),
            ),
          // Map
          Expanded(
            flex: 4,
            child: _isLoading 
                ? const Center(child: CircularProgressIndicator())
                : _buildMap(),
          ),
          // Event Timeline
          Expanded(
            flex: 3,
            child: _isLoading
                ? const Center(child: Text('Loading events...'))
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: timelineEvents.length,
                    itemBuilder: (ctx, idx) {
                      final evt = timelineEvents[idx];
                      final isPing = evt.containsKey('recordedAt');
                      
                      // Filter frequent pings unless first/last
                      if (isPing && idx % 15 != 0 && idx != 0 && idx != timelineEvents.length - 1) {
                        return const SizedBox.shrink();
                      }

                      final time = DateTime.parse(evt['recordedAt'] ?? evt['timestamp']).toLocal();
                      
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 8.0),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SizedBox(
                              width: 60,
                              child: Text(
                                DateFormat('HH:mm').format(time),
                                style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.grey, fontSize: 12),
                              ),
                            ),
                            Container(
                              margin: const EdgeInsets.symmetric(horizontal: 8),
                              width: 2,
                              height: 40,
                              color: Colors.grey.shade300,
                            ),
                            Expanded(
                              child: Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: isPing ? Colors.white : Colors.purple.shade50,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: isPing ? Colors.grey.shade200 : Colors.purple.shade100)
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      isPing ? 'Location Ping' : 'Job Event: ${evt['eventType']}',
                                      style: TextStyle(
                                        fontWeight: FontWeight.bold,
                                        color: isPing ? Colors.black87 : Colors.purple.shade700
                                      ),
                                    ),
                                    if (isPing && evt['speed'] != null)
                                      Text('Speed: ${(evt['speed'] * 3.6).toStringAsFixed(1)} km/h', style: const TextStyle(fontSize: 12, color: Colors.black54)),
                                    if (!isPing && evt['details'] != null)
                                      Text(evt['details'].toString(), style: const TextStyle(fontSize: 12, color: Colors.black54), maxLines: 2, overflow: TextOverflow.ellipsis),
                                  ],
                                ),
                              ),
                            )
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
