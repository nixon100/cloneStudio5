const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(function(file) {
        file = dir + '/' + file;
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walk(file));
        } else { 
            if(file.endsWith('.tsx') || file.endsWith('.ts')) {
                results.push(file);
            }
        }
    });
    return results;
}

const files = walk('src');
files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    let new_content = content;
    
    // >$ to >₹
    new_content = new_content.replace(/>\$/g, '>₹');
    // -$ to -₹
    new_content = new_content.replace(/-\$/g, '-₹');
    // $${ to ₹${
    new_content = new_content.replace(/\$\$\{/g, '₹${');
    // $ followed by number to ₹ followed by number
    new_content = new_content.replace(/\$([0-9])/g, '₹$1');
    
    if (content !== new_content) {
        fs.writeFileSync(file, new_content, 'utf8');
        console.log(`Updated ${file}`);
    }
});
