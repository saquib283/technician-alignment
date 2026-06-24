import os
import re
import glob
import json

arb_path = r'c:\PROJECTS\CURRENT_DEVELOPMENT\Technician-Alignment\mobile-app\lib\l10n\app_en.arb'

with open(arb_path, 'r', encoding='utf-8') as f:
    arb_data = json.load(f)

all_files = glob.glob('lib/**/*.dart', recursive=True)

def to_camel_case(text):
    s = re.sub(r'[^a-zA-Z0-9 ]', '', text)
    words = s.split()
    if not words:
        return 'unknownKey'
    return words[0].lower() + ''.join(word.capitalize() for word in words[1:])

def camel_case_for_text(text):
    base = to_camel_case(text)
    if not base or base == 'unknownKey':
        return None
    for k, v in arb_data.items():
        if v == text and not k.startswith('@'):
            return k
    key = base
    counter = 1
    while key in arb_data and arb_data[key] != text:
        key = f"{base}{counter}"
        counter += 1
    return key

added_keys = 0

for filepath in all_files:
    if 'lib\\l10n' in filepath or 'lib\\services' in filepath or 'ai_translated_text.dart' in filepath:
        continue
        
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    original_content = content
    
    def replace_match(match):
        global added_keys
        has_const = match.group(1)
        quote = match.group(2)
        text = match.group(3)
        
        if not text.strip():
            return match.group(0)
            
        key = camel_case_for_text(text)
        if not key:
            return match.group(0)
            
        if key not in arb_data:
            arb_data[key] = text
            added_keys += 1
            
        # Also need to make sure AppLocalizations is imported!
        return f"Text(AppLocalizations.of(context)!.{key}"

    # Pattern: optional const, then AiTranslatedText(, then quote, then text (no $), then quote.
    new_content = re.sub(r"(const\s+)?AiTranslatedText\(\s*(['\"])([^$]*?)\2", replace_match, content)
    
    if new_content != original_content:
        # ensure import exists
        if "import 'package:technician_alignment/l10n/app_localizations.dart';" not in new_content:
            import_stmt = "import 'package:technician_alignment/l10n/app_localizations.dart';\n"
            last_import = new_content.rfind("import '")
            if last_import != -1:
                end_of_line = new_content.find('\n', last_import)
                new_content = new_content[:end_of_line+1] + import_stmt + new_content[end_of_line+1:]
            else:
                new_content = import_stmt + new_content

        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print(f"Updated {filepath}")

# Save updated arb file
with open(arb_path, 'w', encoding='utf-8') as f:
    json.dump(arb_data, f, indent=2)

print(f"Added {added_keys} new keys to app_en.arb.")
