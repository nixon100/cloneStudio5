import * as fabric from 'fabric';

async function run() {
  const { objects, options } = await fabric.loadSVGFromURL(`file://${process.cwd()}/public/stickers/designs/001.svg`);
  console.log('Objects:', objects.map(o => o.type));
  const group = fabric.util.groupSVGElements(objects, options);
  console.log('Group objects:', group.getObjects ? group.getObjects().length : 0);
}
run().catch(console.error);
