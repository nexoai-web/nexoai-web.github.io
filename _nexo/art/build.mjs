import {build} from 'esbuild';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read = path => readFileSync(path,'utf8');
const parts = ['start','plan','legacy','sprites','shaders','details','portrait','world','ui'];
const input = parts.map(id=>read(id+'.js')).join('\n');
const result=await build({stdin:{contents:input,resolveDir:process.cwd()},bundle:true,
  minify:true,format:'iife',globalName:'NexoStudio',write:false});
const page=read('../../index.html');
const begin='/* NEXO_STUDIO_START */',end='/* NEXO_STUDIO_END */';
const a=page.indexOf(begin),b=page.indexOf(end);
if(a<0||b<=a||page.lastIndexOf(begin)!==a||page.lastIndexOf(end)!==b)throw Error('Missing or ambiguous engine markers');
const code=result.outputFiles[0].text.replace(/[ \t]+$/gm,"").replaceAll('</script','<\\/script');
const output=page.slice(0,a+begin.length)+'\n'+code+'\n'+page.slice(b);
if(output!==page)writeFileSync('../../index.html',output);
