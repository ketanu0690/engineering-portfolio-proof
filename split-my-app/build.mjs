import { readFile, writeFile } from 'node:fs/promises';
const [html,css,js,image]=await Promise.all([
  readFile(new URL('./public/index.html',import.meta.url),'utf8'),
  readFile(new URL('./public/styles.css',import.meta.url),'utf8'),
  readFile(new URL('./public/app.js',import.meta.url),'utf8'),
  readFile(new URL('./public/art.jpg',import.meta.url)),
]);
const portable=html
  .replace('<link rel="stylesheet" href="./styles.css">',()=>'<style>\n'+css+'</style>')
  .replace('<script src="./app.js"></script>',()=>'<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('src="./art.jpg"','src="data:image/jpeg;base64,'+image.toString('base64')+'"');
await writeFile(process.argv[2]||'Split-My-App.html',portable);
