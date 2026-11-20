import React, {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';

// Selector sin el menú nativo del sistema. El foco permanece en el disparador.
export default function SelectMenu({label,value,options,onChange,placeholder='Selecciona una opción',className='',disabled=false,name,required=false}) {
  const id=useId(), trigger=useRef(null), menu=useRef(null), search=useRef({text:'',time:0});
  const [open,setOpen]=useState(false),[active,setActive]=useState(0),[position,setPosition]=useState(null);
  const [invalid,setInvalid]=useState(false);
  const selected=options.findIndex(option=>option.value===value);
  function show(index=selected>=0?selected:0) {if(disabled||!options.length)return;setActive(index);setOpen(true);}
  function choose(index) {const option=options[index];if(!option)return;setInvalid(false);onChange(option.value);setOpen(false);trigger.current?.focus({preventScroll:true});}
  useLayoutEffect(()=>{
    if(!open)return;
    function place() {
      const rect=trigger.current?.getBoundingClientRect();if(!rect)return;
      const viewport=window.visualViewport;
      const height=viewport?.height || window.innerHeight, width=viewport?.width || window.innerWidth;
      const offsetTop=viewport?.offsetTop || 0, offsetLeft=viewport?.offsetLeft || 0;
      const below=height+offsetTop-rect.bottom-20, above=rect.top-offsetTop-20;
      const desired=Math.min(320,options.length*60+16), upwards=below<desired&&above>below;
      const maxHeight=Math.max(60,Math.min(320,upwards?above:below));
      const menuWidth=Math.min(Math.max(rect.width,240),width-24);
      setPosition({left:Math.max(offsetLeft+12,Math.min(rect.left,width+offsetLeft-menuWidth-12)),width:menuWidth,maxHeight,
        ...(upwards?{bottom:window.innerHeight-rect.top+8}:{top:rect.bottom+8})});
    }
    place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
    window.visualViewport?.addEventListener('resize',place);
    return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);window.visualViewport?.removeEventListener('resize',place);};
  },[open,options.length]);
  useEffect(()=>{
    if(!open)return;
    function outside(event){if(!trigger.current?.contains(event.target)&&!menu.current?.contains(event.target))setOpen(false);}
    document.addEventListener('pointerdown',outside);
    return()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  useLayoutEffect(()=>{
    const list=menu.current,option=document.getElementById(`${id}-option-${active}`);
    if(!open||!list||!option)return;
    // Desplaza solo las opciones; nunca el formulario que está detrás del menú.
    if(option.offsetTop<list.scrollTop)list.scrollTop=option.offsetTop;
    else if(option.offsetTop+option.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=option.offsetTop+option.offsetHeight-list.clientHeight;
  },[open,active,id]);
  useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  function keyboard(event) {
    if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();setOpen(false);return;}
    if(event.key==='Tab'){setOpen(false);return;}
    if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();
      if(!open){show(event.key==='End'||event.key==='ArrowUp'&&selected<0?options.length-1:event.key==='Home'?0:selected>=0?selected:0);return;}
      setActive(index=>event.key==='Home'?0:event.key==='End'?options.length-1:Math.max(0,Math.min(options.length-1,index+(event.key==='ArrowDown'?1:-1))));return;
    }
    if(event.key==='Enter'||event.key===' '){event.preventDefault();if(open)choose(active);else show();return;}
    if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
      const now=Date.now();search.current={text:(now-search.current.time<700?search.current.text:'')+event.key.toLocaleLowerCase('es'),time:now};
      const index=options.findIndex(option=>option.label.toLocaleLowerCase('es').startsWith(search.current.text));
      if(index>=0){event.preventDefault();show(index);}
    }
  }
  return <div className={`select-field ${className}`}>
    <span className="select-field-label" id={`${id}-label`}>{label}</span>
    {name&&<select className="select-native sr-only" name={name} value={value} required={required} disabled={disabled} tabIndex={-1} aria-hidden="true"
      onChange={event=>{setInvalid(false);onChange(event.target.value);}} onInvalid={event=>{event.preventDefault();setInvalid(true);trigger.current?.focus();}}>
      <option value="">{placeholder}</option>{options.filter(option=>option.value!=='').map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
    </select>}
    <button ref={trigger} type="button" className="select-trigger" role="combobox" aria-haspopup="listbox" aria-expanded={open}
      aria-required={required||undefined} aria-invalid={invalid||undefined} aria-describedby={invalid?`${id}-error`:undefined}
      aria-controls={open?`${id}-list`:undefined} aria-activedescendant={open?`${id}-option-${active}`:undefined}
      aria-labelledby={`${id}-label ${id}-value`} disabled={disabled} onKeyDown={keyboard}
      onBlur={()=>setOpen(false)} onClick={()=>open?setOpen(false):show()}>
      <span id={`${id}-value`} className={selected<0?'select-placeholder':''}>{selected>=0?options[selected].label:placeholder}</span>
      <svg className="select-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>
    </button>
    {invalid&&<small className="image-field-error" id={`${id}-error`}>Selecciona una opción para continuar.</small>}
    {open&&createPortal(<div ref={menu} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="select-menu" style={position?{...position}:{visibility:'hidden'}}>
      {options.map((option,index)=><div key={option.value} id={`${id}-option-${index}`} role="option" aria-selected={option.value===value}
        className={`select-option${index===active?' is-active':''}`} onPointerMove={()=>setActive(index)} onPointerDown={event=>event.preventDefault()} onClick={()=>choose(index)}>
        <span className="select-option-copy"><span>{option.label}</span>{option.description&&<small>{option.description}</small>}</span>
        {option.value===value&&<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 10 4 4 8-8"/></svg>}
      </div>)}
    </div>,document.body)}
  </div>;
}
