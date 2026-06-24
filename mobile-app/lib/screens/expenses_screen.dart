import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'add_expense_screen.dart';
import 'package:intl/intl.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class ExpensesScreen extends StatefulWidget {
  const ExpensesScreen({super.key});

  @override
  State<ExpensesScreen> createState() => _ExpensesScreenState();
}

class _ExpensesScreenState extends State<ExpensesScreen> {
  bool _isLoading = true;
  List<dynamic> _expenses = [];

  @override
  void initState() {
    super.initState();
    _fetchExpenses();
  }

  Future<void> _fetchExpenses() async {
    setState(() => _isLoading = true);
    try {
      final res = await ApiService().getExpenses();
      if (res['expenses'] != null) {
        setState(() {
          _expenses = res['expenses'];
        });
      }
    } catch (e) {
      debugPrint('Error fetching expenses: $e');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'Approved': return Colors.green;
      case 'Rejected': return Colors.red;
      case 'Pending': default: return Colors.orange;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.myExpenses),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () async {
              final result = await Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => const AddExpenseScreen()),
              );
              if (result == true) {
                _fetchExpenses();
              }
            },
          )
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _expenses.isEmpty
              ? Center(child: Text(AppLocalizations.of(context)!.noExpensesFound))
              : RefreshIndicator(
                  onRefresh: _fetchExpenses,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _expenses.length,
                    itemBuilder: (context, index) {
                      final expense = _expenses[index];
                      final amount = expense['amount']?.toString() ?? '0.00';
                      final category = expense['category'] ?? 'Other';
                      final reason = expense['reason'] ?? '';
                      final status = expense['status'] ?? 'Pending';
                      final date = expense['createdAt'] != null
                          ? DateFormat.yMMMd().format(DateTime.parse(expense['createdAt']))
                          : '';

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: ListTile(
                          leading: CircleAvatar(
                            backgroundColor: Theme.of(context).colorScheme.primaryContainer,
                            child: const Icon(Icons.receipt_long),
                          ),
                          title: AiTranslatedText('\$$amount - $category', style: const TextStyle(fontWeight: FontWeight.bold)),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              AiTranslatedText(reason, maxLines: 1, overflow: TextOverflow.ellipsis),
                              const SizedBox(height: 4),
                              AiTranslatedText(date, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                            ],
                          ),
                          trailing: Chip(
                            label: AiTranslatedText(status, style: const TextStyle(fontSize: 12, color: Colors.white)),
                            backgroundColor: _getStatusColor(status),
                            padding: EdgeInsets.zero,
                          ),
                          isThreeLine: true,
                        ),
                      );
                    },
                  ),
                ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () async {
          final result = await Navigator.push(
            context,
            MaterialPageRoute(builder: (_) => const AddExpenseScreen()),
          );
          if (result == true) {
            _fetchExpenses();
          }
        },
        icon: const Icon(Icons.add),
        label: Text(AppLocalizations.of(context)!.addExpense),
      ),
    );
  }
}
