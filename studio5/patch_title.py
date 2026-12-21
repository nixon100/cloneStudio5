import re

with open('src/components/UserPortal.tsx', 'r') as f:
    content = f.read()

content = content.replace('>Client Dashboard</h2>', '>Personal Atelier</h2>')

with open('src/components/UserPortal.tsx', 'w') as f:
    f.write(content)

print("Title updated")
