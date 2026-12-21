import os
import re

directory = 'src'
for root, dirs, files in os.walk(directory):
    for file in files:
        if file.endswith(('.tsx', '.ts')):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # Replace >$ with >₹
            new_content = re.sub(r'>\$', '>₹', content)
            # Replace -$ with -₹
            new_content = re.sub(r'-\$', r'-₹', new_content)
            # Replace $${ with ₹${ (for cases like $${finalTotal})
            new_content = re.sub(r'\$\$\{', r'₹${', new_content)
            # Replace "\$" with "₹" where it proceeds a number
            new_content = re.sub(r'\$([0-9])', r'₹\1', new_content)
            # Replace " $" with " ₹" where followed by a number
            new_content = re.sub(r' \$([0-9])', r' ₹\1', new_content)
            # Replace "$\{" where it's meant to be literal dollar but actually it's just `${` ... Wait, no `${` is JS template literal, we shouldn't touch it unless there's a literal dollar before it like ` $${`.
            # Wait, what if it's `\$` inside a string? 
            # In TSX, `$${var}` becomes `₹${var}` (already handled).
            
            if content != new_content:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"Updated {path}")
