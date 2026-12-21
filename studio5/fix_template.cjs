const fs = require('fs');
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
    let new_content = content.replace(/-₹\{/g, '-${');
    if (content !== new_content) {
        fs.writeFileSync(file, new_content, 'utf8');
        console.log(`Updated ${file}`);
    }
});
