import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/utils/error_handler.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';
import 'create_job_screen.dart';

class SelectTicketScreen extends StatefulWidget {
  const SelectTicketScreen({super.key});

  @override
  State<SelectTicketScreen> createState() => _SelectTicketScreenState();
}

class _SelectTicketScreenState extends State<SelectTicketScreen> {
  final ApiService _apiService = ApiService();
  bool _isLoading = true;
  List<dynamic> _tickets = [];
  String _searchQuery = '';
  
  String _statusFilter = 'open';
  String _priorityFilter = 'all';

  final List<String> _statusOptions = ['all', 'open', 'closed', 'reopen', 'flagged'];
  final List<String> _priorityOptions = ['all', 'High', 'Medium', 'Low'];

  @override
  void initState() {
    super.initState();
    _fetchTickets();
  }

  Future<void> _fetchTickets() async {
    setState(() => _isLoading = true);
    try {
      final response = await _apiService.getTickets(
        status: _statusFilter,
        priority: _priorityFilter,
        search: _searchQuery,
      );
      if (mounted) {
        setState(() {
          _tickets = response['tickets'] ?? [];
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _isLoading = false);
        ErrorHandler.showErrorSnackbar(context, 'Failed to load tickets: $e');
      }
    }
  }

  void _proceedToJobCreation(Map<String, dynamic>? ticket) {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => CreateJobScreen(initialTicket: ticket),
      ),
    );
  }

  String _capitalize(String s) => s.isNotEmpty ? '${s[0].toUpperCase()}${s.substring(1)}' : s;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    final filteredTickets = _tickets.where((t) {
      final q = _searchQuery.toLowerCase().trim();
      if (q.isEmpty) return true;
      
      final title = t['title']?.toString().toLowerCase() ?? '';
      final tNo = t['ticket_no']?.toString().toLowerCase() ?? '';
      final idStr = t['id']?.toString().toLowerCase() ?? '';
      
      return title.contains(q) || tNo.contains(q) || idStr.contains(q);
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.selectServiceTicket, style: const TextStyle(fontWeight: FontWeight.w600)),
        centerTitle: true,
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              children: [
                TextField(
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    hintText: AppLocalizations.of(context)!.searchTickets,
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchQuery.isNotEmpty 
                        ? IconButton(
                            icon: const Icon(Icons.send_rounded),
                            onPressed: _fetchTickets,
                            tooltip: 'Search Server',
                          )
                        : null,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
                    filled: true,
                    fillColor: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
                  ),
                  onChanged: (val) => setState(() => _searchQuery = val),
                  onSubmitted: (val) {
                    setState(() => _searchQuery = val);
                    _fetchTickets();
                  },
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: _statusFilter,
                            isExpanded: true,
                            icon: const Icon(Icons.filter_list_rounded, size: 20),
                            items: _statusOptions.map((opt) {
                              return DropdownMenuItem(
                                value: opt,
                                child: Text(
                                  opt == 'all' ? AppLocalizations.of(context)!.allStatus :
                                  opt == 'open' ? AppLocalizations.of(context)!.filterOpen :
                                  opt == 'closed' ? AppLocalizations.of(context)!.filterClosed :
                                  opt == 'reopen' ? AppLocalizations.of(context)!.filterReopen :
                                  opt == 'flagged' ? AppLocalizations.of(context)!.filterFlagged :
                                  _capitalize(opt),
                                  style: const TextStyle(fontSize: 14)
                                ),
                              );
                            }).toList(),
                            onChanged: (val) {
                              if (val != null) {
                                setState(() => _statusFilter = val);
                                _fetchTickets();
                              }
                            },
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          color: colorScheme.surfaceContainerHighest.withValues(alpha: 0.3),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: colorScheme.outline.withValues(alpha: 0.2)),
                        ),
                        child: DropdownButtonHideUnderline(
                          child: DropdownButton<String>(
                            value: _priorityFilter,
                            isExpanded: true,
                            icon: const Icon(Icons.flag_rounded, size: 20),
                            items: _priorityOptions.map((opt) {
                              return DropdownMenuItem(
                                value: opt,
                                child: Text(
                                  opt == 'all' ? AppLocalizations.of(context)!.allPriority :
                                  opt == 'High' ? AppLocalizations.of(context)!.priorityHigh :
                                  opt == 'Medium' ? AppLocalizations.of(context)!.priorityMedium :
                                  opt == 'Low' ? AppLocalizations.of(context)!.priorityLow :
                                  opt,
                                  style: const TextStyle(fontSize: 14)
                                ),
                              );
                            }).toList(),
                            onChanged: (val) {
                              if (val != null) {
                                setState(() => _priorityFilter = val);
                                _fetchTickets();
                              }
                            },
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : filteredTickets.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.inbox_rounded, size: 64, color: colorScheme.outline.withValues(alpha: 0.5)),
                            const SizedBox(height: 16),
                            Text(AppLocalizations.of(context)!.noTicketsFound, style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 16)),
                            const SizedBox(height: 8),
                            Text(AppLocalizations.of(context)!.tryAdjustingFilters, style: TextStyle(color: colorScheme.onSurfaceVariant.withValues(alpha: 0.7), fontSize: 14)),
                          ],
                        ),
                      )
                    : ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8).copyWith(bottom: 80), // padding for FAB
                        itemCount: filteredTickets.length,
                        separatorBuilder: (context, _) => const SizedBox(height: 12),
                        itemBuilder: (context, index) {
                          final t = filteredTickets[index];
                          final priorityColor = t['priority'] == 1
                              ? Colors.red
                              : (t['priority'] == 2 ? Colors.orange : Colors.green);
                          
                          String statusText = t['status']?.toString() ?? 'open';
                          Color statusColor = Colors.blue;
                          if (statusText == 'closed') statusColor = Colors.grey;
                          if (statusText == 'flagged') statusColor = Colors.orange;

                          return Card(
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(16),
                              side: BorderSide(color: colorScheme.outline.withValues(alpha: 0.2)),
                            ),
                            margin: EdgeInsets.zero,
                            child: InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () => _proceedToJobCreation(t),
                              child: Padding(
                                padding: const EdgeInsets.all(16.0),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Row(
                                          children: [
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                              decoration: BoxDecoration(
                                                color: colorScheme.primaryContainer.withValues(alpha: 0.5),
                                                borderRadius: BorderRadius.circular(8),
                                              ),
                                              child: Text(
                                                t['ticket_no']?.toString() ?? 'Unknown',
                                                style: TextStyle(
                                                  color: colorScheme.primary,
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 12,
                                                ),
                                              ),
                                            ),
                                            const SizedBox(width: 8),
                                            Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                              decoration: BoxDecoration(
                                                color: statusColor.withValues(alpha: 0.1),
                                                border: Border.all(color: statusColor.withValues(alpha: 0.3)),
                                                borderRadius: BorderRadius.circular(8),
                                              ),
                                              child: Text(
                                                statusText == 'open' ? AppLocalizations.of(context)!.filterOpen :
                                                statusText == 'closed' ? AppLocalizations.of(context)!.filterClosed :
                                                statusText == 'reopen' ? AppLocalizations.of(context)!.filterReopen :
                                                statusText == 'flagged' ? AppLocalizations.of(context)!.filterFlagged :
                                                _capitalize(statusText),
                                                style: TextStyle(
                                                  color: statusColor,
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 10,
                                                ),
                                              ),
                                            ),
                                          ],
                                        ),
                                        Row(
                                          children: [
                                            Container(
                                              width: 8,
                                              height: 8,
                                              decoration: BoxDecoration(shape: BoxShape.circle, color: priorityColor),
                                            ),
                                            const SizedBox(width: 4),
                                            Text(
                                              t['priority'] == 1 ? AppLocalizations.of(context)!.priorityHigh : (t['priority'] == 2 ? AppLocalizations.of(context)!.priorityMedium : AppLocalizations.of(context)!.priorityLow),
                                              style: TextStyle(fontSize: 12, color: colorScheme.onSurfaceVariant),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      t['title'] ?? 'No Title',
                                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    const SizedBox(height: 8),
                                    Row(
                                      children: [
                                        Icon(Icons.person_outline_rounded, size: 14, color: colorScheme.onSurfaceVariant),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(
                                            t['customer']?['full_name'] ?? AppLocalizations.of(context)!.noCustomer,
                                            style: TextStyle(color: colorScheme.onSurfaceVariant, fontSize: 13),
                                            maxLines: 1,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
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
