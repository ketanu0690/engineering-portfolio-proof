import { readFile, writeFile } from 'node:fs/promises';

const load = name => readFile(new URL('./public/'+name,import.meta.url));
const [html,css,logic,app,art] = await Promise.all(
  ['index.html','styles.css','inventory.js','app.js','counter.jpg'].map(load),
);
const inline = script => '<script>\n'+String(script).replace(/<\/script/gi,'<\\/script')+'\n</script>';
const portable = String(html)
  .replace(/<!-- hosted-demo-start -->[\s\S]*?<!-- hosted-demo-end -->/,'')
  .replace('<a class="hosted" href="#demo">Demo</a>','')
  .replace('<link rel="stylesheet" href="./styles.css">',()=>'<style>\n'+css+'\n</style>')
  .replace('<script src="./inventory.js"></script>',()=>inline(logic))
  .replace('<script src="./app.js"></script>',()=>inline(app))
  .replace('src="./counter.jpg"','src="data:image/jpeg;base64,'+art.toString('base64')+'"');
await writeFile(process.argv[2]||'Stock-Preflight.html',portable);
