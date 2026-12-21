import re

with open('src/components/AdminPortal.tsx', 'r') as f:
    content = f.read()

# Replace the Mongo schema enum
content = content.replace("enum: ['Pending', 'Approved', 'Printing', 'Processing', 'Shipped']", "enum: ['Pending', 'Approved', 'Printing', 'Processing', 'Shipped', 'Cancelled']")

# Replace statuses array map
old_statuses = "const statuses = hasCustom ? ['Pending', 'Approved', 'Printing', 'Shipped'] : ['Pending', 'Approved', 'Processing', 'Shipped'];"
new_statuses = "const statuses = hasCustom ? ['Pending', 'Approved', 'Printing', 'Shipped', 'Cancelled'] : ['Pending', 'Approved', 'Processing', 'Shipped', 'Cancelled'];"

content = content.replace(old_statuses, new_statuses)

# Replace select options
old_select = """                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Printing">Printing</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>"""
new_select = """                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Printing">Printing</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Cancelled">Cancelled</option>"""

content = content.replace(old_select, new_select)

with open('src/components/AdminPortal.tsx', 'w') as f:
    f.write(content)

print("Patched AdminPortal enum")
