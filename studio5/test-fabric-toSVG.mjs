import { JSDOM } from 'jsdom';
const jsdom = new JSDOM();
global.window = jsdom.window;
global.document = jsdom.window.document;

import * as fabric from 'fabric';

const canvas = new fabric.Canvas(null, { width: 500, height: 500 });
const rect = new fabric.Rect({ width: 100, height: 100, fill: 'red' });
canvas.add(rect);
console.log(rect.toSVG());
