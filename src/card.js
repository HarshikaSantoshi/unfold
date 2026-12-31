export const occasions=['Happy New Year','Happy Birthday','Happy Anniversary','Thank You','Congratulations','With Love','Thinking of You','Season’s Greetings','New Beginnings','You’ve Got This']
export const editions=['New York','San Francisco','In Full Bloom','Paris','Crimson Romance','Winter Wonderland','Up and Away','Mumbai']
export const title=id=>id===5?'Snow Globe':id===6?'Up and Away':floral(id)?'In Full Bloom':'Midnight'
export const subtitle=id=>id===2?'Botanical Collection':id===6?'Sunrise Collection':editions[id]
export const lightPaper=id=>floral(id)||id===6
export const floral=id=>id===2||id===4
export const headline=card=>card.greeting.trim()||occasions[card.occasion]+(card.occasion?'':' 2027')
export function example(design){
  if(design===5)return {...sample,design,occasion:7,message:'May every window glow with warmth, and every day bring a little wonder.'}
  if(design===6)return {...sample,design,occasion:8,message:'Here’s to the wide skies ahead and all the places your courage will take you.'}
  if(design===4)return {...sample,design,occasion:5,message:'Every ordinary day with you is something worth celebrating.'}
  return {...sample,design}
}
export const palettes=[['Antique gold','Rose gold','Moonlight'],['English garden','Apricot','Lavender'],['Ruby & gold','Bordeaux','Scarlet'],['Frosted silver','Evergreen','Champagne'],['First light','Wisteria','Sea glass']]
export const sample={v:1,greeting:'',design:0,palette:0,occasion:0,to:'Amelia',from:'Julian',message:'May the year ahead be filled with wonder, bright beginnings and a little magic.'}
export const limits={to:40,from:40,message:320,greeting:64}
export function validate(value){
  if(!value || value.v!==1) return null
  const clean={...sample}
  for(const [key,max] of Object.entries({design:editions.length-1,palette:2,occasion:occasions.length-1})){
    const n=value[key]
    if(!Number.isInteger(n)||n<0||n>max)return null
    clean[key]=n
  }
  for(const [key,max] of Object.entries(limits)){
    if(key==='greeting'&&value[key]===undefined)continue // V1 links
    const s=value[key]
    if(typeof s!=='string'||s.length>max||/[\x00-\x08\x0b-\x1f]/.test(s))return null
    clean[key]=s
  }
  return clean
}
export function decode(hash){
  try{
    if(!hash.startsWith('#card=')||hash.length>6000)return null
    return validate(JSON.parse(decodeURIComponent(hash.slice(6))))
  }catch{return null}
}
export function link(card){
  return location.href.split('#')[0]+'#card='+encodeURIComponent(JSON.stringify(card))
}
