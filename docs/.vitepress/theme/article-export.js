const mediaPattern = /\(https:\/\/ihong-he\.github\.io\/ai-note\/media\/([a-f0-9]+\.(?:png|webp|gif|jpe?g|avif|svg))\)/gi

export function download(blob, filename){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

export async function request(url,signal){
  const abort=new AbortController()
  const stop=()=>abort.abort()
  signal.throwIfAborted()
  signal.addEventListener('abort',stop)
  const timer=setTimeout(stop,30000)
  try{
    const response=await fetch(url,{signal:abort.signal})
    if(!response.ok)throw Error('HTTP '+response.status)
    return await response.blob()
  }finally{
    clearTimeout(timer)
    signal.removeEventListener('abort',stop)
  }
}

export async function archive(md,name,base,signal,progress){
  const {default:JSZip}=await import('jszip')
  const zip=new JSZip()
  const files=[...new Set(Array.from(md.matchAll(mediaPattern),m=>m[1]))]
  const paths=new Map()
  let next=0,done=0
  async function worker(){
    while(next<files.length){
      const i=next++, file=files[i]
      const path='images/image-'+String(i+1).padStart(3,'0')+'.'+file.split('.').pop()
      for(let attempt=0;attempt<3;attempt++){
        try{
          const blob=await request(base+file,signal)
          if(!blob.size || !blob.type.startsWith('image/'))throw Error('Invalid image')
          zip.file(path,await blob.arrayBuffer())
          paths.set(file,path)
          break
        }catch{
          signal.throwIfAborted()
          if(attempt<2)await new Promise(r=>setTimeout(r,400*(attempt+1)))
        }
      }
      progress('下载图片 '+(++done)+' / '+files.length)
    }
  }
  await Promise.all(Array.from({length:4},worker))
  signal.throwIfAborted()
  zip.file(name+'.md',md.replace(mediaPattern,(match,file)=>paths.has(file)?'('+paths.get(file)+')':match))
  const blob=await zip.generateAsync({type:'blob'},({percent})=>progress('正在打包 '+Math.floor(percent)+'%'))
  return {blob,missing:files.length-paths.size}
}

// Isolate the article so navigation, reader controls and search never print.
export async function printArticle(name,signal,progress){
  const source=document.querySelector('.VPDoc .vp-doc')
  if(!source)throw Error('Missing article')
  const paper=document.createElement('article')
  paper.id='lecture-print'
  for(const node of source.childNodes)paper.append(node.cloneNode(true))
  paper.querySelectorAll('button,.header-anchor,.lang,.line-numbers-wrapper,video').forEach(el=>el.remove())
  paper.querySelectorAll('[style]').forEach(el=>el.removeAttribute('style'))
  const images=[...paper.querySelectorAll('img')]
  for(const img of images)img.loading='eager'
  document.body.append(paper)
  const title=document.title
  let timer,done=0
  try{
    await Promise.race([
      Promise.all(images.map(async img=>{
        await img.decode()
        progress('准备图片 '+(++done)+' / '+images.length)
      })),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timeout')),60000)})
    ])
    await document.fonts.ready
    signal.throwIfAborted()
    document.title=name
    window.print()
  }finally{
    clearTimeout(timer)
    paper.remove()
    if(document.title===name)document.title=title
  }
}
