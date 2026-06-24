import os
import re

files_to_process = [
    # Phase 1
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\technician\technician_layout.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\main_shell.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\widgets\global_app_bar.dart",
    # Phase 2
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\quick_actions\new_request_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\quick_actions\scan_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\quick_actions\tools_screen.dart",
    # Phase 3
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\checklist_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\timesheet_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\expenses_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\profile_screen.dart",
    # Phase 4
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\chat_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\messages_screen.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\screens\notifications_screen.dart",
    # Phase 5
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\widgets\job_card.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\widgets\summary_card.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\widgets\calendar_strip.dart",
    r"c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\widgets\offline_banner.dart"
]

for filepath in files_to_process:
    if not os.path.exists(filepath):
        print(f"Not found: {filepath}")
        continue
        
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # If the file doesn't use Text(, skip
    if 'Text(' not in content:
        print(f"Skipping (no Text): {filepath}")
        continue

    # Add import if not exists
    if 'AiTranslatedText' not in content:
        import_stmt = "import 'package:technician_alignment/widgets/ai_translated_text.dart';\n"
        # insert after last import
        last_import = content.rfind("import '")
        if last_import != -1:
            end_of_line = content.find('\n', last_import)
            content = content[:end_of_line+1] + import_stmt + content[end_of_line+1:]
        else:
            content = import_stmt + content

    # Replace exactly `Text(`
    content = re.sub(r'\bText\(', 'AiTranslatedText(', content)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
        
    print(f"Processed: {filepath}")
