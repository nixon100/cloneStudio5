const fabric = require('fabric').fabric;

const canvas = new fabric.StaticCanvas(null, { width: 500, height: 500 });
const rect = new fabric.Rect({ width: 100, height: 100, fill: 'red' });
canvas.add(rect);
console.log(rect.toDataURL ? "Exists" : "Not exists");
