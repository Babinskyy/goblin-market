import {copyFile,mkdir,rm} from 'node:fs/promises'
import {files} from '../public-files.js'

const root=new URL('../',import.meta.url)
const dist=new URL('dist/',root)
await rm(dist,{recursive:true,force:true})
for (const [path,source] of Object.entries(files)) {
  const target=new URL(path==='/'?'index.html':path.slice(1),dist)
  await mkdir(new URL('.',target),{recursive:true})
  await copyFile(new URL(source,root),target)
}
console.log('Pliki publiczne w dist:',Object.keys(files).length)
