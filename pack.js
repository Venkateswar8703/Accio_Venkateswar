function readIndex(index,files){
  if(!Array.isArray(index)||!index.length) throw Error('Empty claim index')
  const ids=new Set()
  return index.map(({claim_id:id,policy_number:policy,files:names})=>{
    if(!/^CLM\d+$/.test(id)||ids.has(id)||!Array.isArray(names)||!names.length) throw Error('Invalid claim index')
    ids.add(id)
    const docs=names.map(name=>{
      const file=files.get('claims/'+id+'/'+name)
      if(!file||!/^\w+\.(jpg|pdf)$/i.test(name)) throw Error('Check documents for '+id)
      return file
    })
    return {id,policy,docs}
  })
}
if(typeof module!=='undefined') module.exports=readIndex
else {
 const el=id=>document.getElementById(id)
 const queue=el('queue'), pages=el('pages'), preview=el('preview')
 let claims=[],url
 function show(){
   if(url) URL.revokeObjectURL(url)
   const file=claims[queue.selectedIndex].docs[pages.selectedIndex]
   url=URL.createObjectURL(file)
   const view=document.createElement(file.name.endsWith('.pdf')?'iframe':'img')
   view.src=url
   view.style='width:100%;max-height:65vh;object-fit:contain;border:0;'+(view.tagName==='IFRAME'?'height:60vh':'')
   preview.replaceChildren(view)
 }
 function select(){
   const c=claims[queue.selectedIndex]
   pages.replaceChildren(...c.docs.map(f=>new Option(f.name)))
   show()
 }
 queue.onchange=select
 pages.onchange=show
 el('folder').onchange=async e=>{
   try {
     const files=new Map(Array.from(e.target.files,f=>[f.webkitRelativePath.split('/').slice(1).join('/'),f]))
     const index=files.get('claims_index.json')
     if(!index) throw Error('Choose the folder containing claims_index.json')
     claims=readIndex(JSON.parse(await index.text()),files)
     queue.replaceChildren(...claims.map(c=>new Option(c.id+' · '+c.policy)))
     el('status').textContent=claims.length+' claims · '+claims.flatMap(c=>c.docs).length+' documents'
     el('viewer').hidden=false
     select()
   }catch(err){el('viewer').hidden=true;el('status').textContent=err.message}
 }
}
