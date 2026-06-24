import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class AddExpenseScreen extends StatefulWidget {
  const AddExpenseScreen({super.key});

  @override
  State<AddExpenseScreen> createState() => _AddExpenseScreenState();
}

class _AddExpenseScreenState extends State<AddExpenseScreen> {
  final _formKey = GlobalKey<FormState>();
  final _amountController = TextEditingController();
  final _reasonController = TextEditingController();
  
  String _selectedCategory = 'Travel';
  final List<String> _categories = ['Travel', 'Meals', 'Supplies', 'Other'];
  
  File? _receiptImage;
  bool _isSubmitting = false;

  Future<void> _pickImage(ImageSource source) async {
    final picker = ImagePicker();
    final picked = await picker.pickImage(source: source, imageQuality: 70);
    if (picked != null) {
      setState(() {
        _receiptImage = File(picked.path);
      });
    }
  }

  Future<void> _submitExpense() async {
    if (!_formKey.currentState!.validate()) return;
    
    // In a real app, you would upload _receiptImage to S3 or similar and get a URL first
    // For this demo, we'll just pass a dummy URL if an image was selected
    String? proofUrl = _receiptImage != null ? "https://example.com/receipt-dummy.jpg" : null;

    setState(() => _isSubmitting = true);

    try {
      final res = await ApiService().submitExpense({
        'amount': _amountController.text,
        'category': _selectedCategory,
        'reason': _reasonController.text,
        'proofUrl': proofUrl,
      });

      if (res['expense'] != null) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(AppLocalizations.of(context)!.expenseSubmittedSuccessfully)));
        Navigator.pop(context, true);
      } else {
        throw Exception(res['error'] ?? 'Failed to submit');
      }
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: AiTranslatedText('Error: $e')));
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  void dispose() {
    _amountController.dispose();
    _reasonController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    InputDecoration customDecoration(String label, IconData icon) {
      return InputDecoration(
        labelText: label,
        prefixIcon: Icon(icon, color: colorScheme.primary),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
        filled: true,
        fillColor: isDark 
            ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) 
            : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
        contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.addExpense, style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
      ),
      body: _isSubmitting
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(AppLocalizations.of(context)!.expenseDetails,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _amountController,
                      decoration: customDecoration('Amount (\$)', Icons.attach_money),
                      keyboardType: const TextInputType.numberWithOptions(decimal: true),
                      validator: (v) => v == null || v.isEmpty ? 'Required' : null,
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<String>(
                      initialValue: _selectedCategory,
                      decoration: customDecoration('Category', Icons.category),
                      items: _categories.map((c) => DropdownMenuItem(value: c, child: AiTranslatedText(c))).toList(),
                      onChanged: (val) {
                        if (val != null) setState(() => _selectedCategory = val);
                      },
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _reasonController,
                      decoration: customDecoration('Reason / Description', Icons.description),
                      maxLines: 3,
                      validator: (v) => v == null || v.isEmpty ? 'Required' : null,
                    ),
                    const SizedBox(height: 32),
                    Text(AppLocalizations.of(context)!.receiptProof,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                        color: colorScheme.onSurface,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    if (_receiptImage != null)
                      Stack(
                        alignment: Alignment.topRight,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(16),
                            child: Image.file(_receiptImage!, height: 200, width: double.infinity, fit: BoxFit.cover),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(8.0),
                            child: Container(
                              decoration: const BoxDecoration(
                                color: Colors.black54,
                                shape: BoxShape.circle,
                              ),
                              child: IconButton(
                                icon: const Icon(Icons.close, color: Colors.white),
                                onPressed: () => setState(() => _receiptImage = null),
                              ),
                            ),
                          )
                        ],
                      )
                    else
                      Container(
                        height: 140,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(16),
                          color: isDark 
                              ? colorScheme.surfaceContainerHighest.withValues(alpha: 0.3) 
                              : colorScheme.surfaceContainerHighest.withValues(alpha: 0.5),
                          border: Border.all(
                            color: colorScheme.outlineVariant,
                            width: 1,
                            style: BorderStyle.solid
                          ),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.cloud_upload_outlined, size: 40, color: colorScheme.primary.withValues(alpha: 0.7)),
                            const SizedBox(height: 12),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                FilledButton.icon(
                                  icon: const Icon(Icons.camera_alt_outlined, size: 18),
                                  label: Text(AppLocalizations.of(context)!.camera),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: colorScheme.primaryContainer,
                                    foregroundColor: colorScheme.onPrimaryContainer,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                  ),
                                  onPressed: () => _pickImage(ImageSource.camera),
                                ),
                                const SizedBox(width: 12),
                                FilledButton.icon(
                                  icon: const Icon(Icons.photo_library_outlined, size: 18),
                                  label: Text(AppLocalizations.of(context)!.gallery),
                                  style: FilledButton.styleFrom(
                                    backgroundColor: colorScheme.primaryContainer,
                                    foregroundColor: colorScheme.onPrimaryContainer,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                                  ),
                                  onPressed: () => _pickImage(ImageSource.gallery),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 48),
                    SizedBox(
                      height: 56,
                      child: FilledButton(
                        onPressed: _submitExpense,
                        style: FilledButton.styleFrom(
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                          elevation: 0,
                        ),
                        child: Text(AppLocalizations.of(context)!.submitExpense, style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      ),
                    ),
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ),
    );
  }
}
