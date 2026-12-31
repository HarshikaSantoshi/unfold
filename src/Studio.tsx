import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {useState} from 'react'
import {sample,editions,title,subtitle,floral,occasions,palettes,limits} from './card.js'

type Card=typeof sample
type Selection='design'|'palette'|'occasion'
type Props={
  card:Card
  redraw:()=>void
  clear:()=>void
  reprint:()=>void
}

function Fields({card,redraw,clear,reprint}:Props){
  const [occasion,setOccasion]=useState(card.occasion)
  const [design,setDesign]=useState(card.design)
  function select(key:Selection,title:string,choices:string[]){
    return <label>{title}
      <select id={key} defaultValue={card[key]} onChange={event=>{
        card[key]=Number(event.currentTarget.value)
        if(key==='occasion')setOccasion(card.occasion)
        if(key==='design')setDesign(card.design)
        redraw()
      }}>
        {choices.map((text,i)=><option key={i} value={i}>{text}</option>)}
      </select>
    </label>
  }
  const input=(key:keyof typeof limits)=>({
    id:key,maxLength:limits[key],defaultValue:card[key],
    onInput:(e:React.FormEvent<HTMLInputElement|HTMLTextAreaElement>)=>{
      card[key]=e.currentTarget.value
      clear()
      if(key==='greeting')reprint()
    }
  })
  return <>
    {select('design','Design',editions.map((name,i)=>i===6?name:title(i)+' · '+subtitle(i)))}
    {select('palette','Palette',palettes[design===7?0:design>=5?design-2:design===4?2:Number(floral(design))])}
    {select('occasion','Occasion',occasions)}
    <label>Printed greeting<input {...input('greeting')} placeholder={occasions[occasion]+(occasion?'':' 2027')}/></label>
    <label>To<input {...input('to')}/></label>
    <label>From<input {...input('from')}/></label>
    <label>Your message<textarea {...input('message')}/></label>
  </>
}

export function mountStudio(host:HTMLElement,props:Props){
  const root=createRoot(host)
  flushSync(()=>root.render(<Fields {...props}/>))
  return ()=>root.unmount()
}
