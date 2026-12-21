const fabric = require('fabric');
async function run() {
  console.log(Object.keys(fabric).filter(k => k.toLowerCase().includes('svg')));
  console.log(Object.keys(fabric.util).filter(k => k.toLowerCase().includes('svg')));
}
run();
