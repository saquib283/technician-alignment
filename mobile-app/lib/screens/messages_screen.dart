import 'package:flutter/material.dart';
import 'package:technician_alignment/services/api_service.dart';
import 'package:technician_alignment/screens/chat_screen.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:technician_alignment/providers/auth_provider.dart';
import 'package:technician_alignment/widgets/ai_translated_text.dart';
import 'package:technician_alignment/l10n/app_localizations.dart';

class MessagesScreen extends StatefulWidget {
  const MessagesScreen({super.key});

  @override
  State<MessagesScreen> createState() => _MessagesScreenState();
}

class _MessagesScreenState extends State<MessagesScreen> {
  bool _isLoading = true;
  String? _error;
  List<dynamic> _conversations = [];

  @override
  void initState() {
    super.initState();
    _fetchConversations();
  }

  Future<void> _fetchConversations() async {
    try {
      final data = await ApiService().getConversations();
      if (mounted) {
        setState(() {
          _conversations = data;
          _isLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _isLoading = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
        final user = context.watch<AuthProvider>().user;

    return Scaffold(
      appBar: AppBar(
        title: Text(AppLocalizations.of(context)!.messages, style: TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.transparent,
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () {
              setState(() => _isLoading = true);
              _fetchConversations();
            },
          ),
        ],
      ),
      body: _buildBody(user),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          // Future feature: Create new message
        },
        child: const Icon(Icons.add_comment),
      ),
    );
  }

  Widget _buildBody(Map<String, dynamic>? user) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_error != null) {
      return Center(
        child: AiTranslatedText(_error!, style: const TextStyle(color: Colors.red)),
      );
    }

    if (_conversations.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.chat_bubble_outline, size: 64, color: Colors.grey.shade400),
            const SizedBox(height: 16),
            Text(AppLocalizations.of(context)!.noMessagesYet,
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.grey.shade600),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      itemCount: _conversations.length,
      itemBuilder: (context, index) {
        final conv = _conversations[index];
        final participants = conv['participants'] as List<dynamic>;
        
        // Find the "other" person in the direct chat, if direct
        String title = conv['title'] ?? 'Conversation';
        String subtitle = 'No messages';
        String avatarUrl = '';
        
        if (conv['type'] == 'Direct') {
          final other = participants.firstWhere((p) => p['user']['id'] != user?['id'], orElse: () => participants[0]);
          title = other['user']['name'] ?? 'Unknown';
          avatarUrl = other['user']['profilePhotoUrl'] ?? '';
        }

        final messages = conv['messages'] as List<dynamic>? ?? [];
        if (messages.isNotEmpty) {
          subtitle = messages[0]['content'] ?? '';
        }

        return ListTile(
          leading: CircleAvatar(
            backgroundColor: Colors.blue.shade100,
            backgroundImage: avatarUrl.isNotEmpty ? NetworkImage(avatarUrl) : null,
            child: avatarUrl.isEmpty ? const Icon(Icons.person, color: Colors.blue) : null,
          ),
          title: AiTranslatedText(title, style: const TextStyle(fontWeight: FontWeight.bold)),
          subtitle: AiTranslatedText(subtitle, maxLines: 1, overflow: TextOverflow.ellipsis),
          trailing: messages.isNotEmpty 
              ? AiTranslatedText(
                  DateFormat('h:mm a').format(DateTime.parse(messages[0]['createdAt']).toLocal()),
                  style: TextStyle(color: Colors.grey.shade500, fontSize: 12),
                )
              : null,
          onTap: () {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => ChatScreen(conversationId: conv['id'], title: title)),
            ).then((_) => _fetchConversations());
          },
        );
      },
    );
  }
}
