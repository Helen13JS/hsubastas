import React, {useEffect,useId,useRef,useState} from 'react';
import AuctionImage from './AuctionImage.jsx';
import {normalizeImageUrl} from '../modules/auctions/imageUrl.js';
import {validateAuctionImage} from '../modules/auctions/imageUploadService.js';

export default function AuctionImageField({category,initialUrl='',onFileChange=()=>{}}) {
  const id=useId(), input=useRef(null);
  const [mode,setMode]=useState(initialUrl?'url':'file'),[url,setUrl]=useState(initialUrl),[file,setFile]=useState(null),[preview,setPreview]=useState(''),[error,setError]=useState('');
  useEffect(()=>{
    if(!file)return setPreview('');
    try{validateAuctionImage(file);}catch{return setPreview('');}
    const objectUrl=URL.createObjectURL(file);setPreview(objectUrl);
    return()=>URL.revokeObjectURL(objectUrl);
  },[file]);
  function switchMode(next){setMode(next);setError('');setFile(null);onFileChange(null);if(input.current){input.current.value='';input.current.setCustomValidity('');}}
  function choose(event){
    const candidate=event.target.files?.[0]||null;setFile(candidate);onFileChange(candidate);setError('');event.target.setCustomValidity('');
    if(candidate)try{validateAuctionImage(candidate);}catch{const message='Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.';setError(message);event.target.setCustomValidity(message);}
  }
  function validate(input){try{normalizeImageUrl(input.value);input.setCustomValidity('');setError('');}catch{const message='Ingresa una URL HTTPS válida, sin espacios ni credenciales.';input.setCustomValidity(message);setError(message);}}
  return <div className="auction-image-field">
    <div className="image-upload-controls"><span className="field-kicker">PRESENTACIÓN DEL REQUERIMIENTO</span><h3 className="image-field-title">Imagen representativa <span className="optional-label">Opcional</span></h3>
      <div className="image-source-options" role="group" aria-label="Origen de la imagen"><button type="button" aria-pressed={mode==='file'} onClick={()=>switchMode('file')}>Desde mi equipo</button><button type="button" aria-pressed={mode==='url'} onClick={()=>switchMode('url')}>Usar un enlace</button></div>
      {mode==='file'?<><input type="hidden" name="image_url" value=""/><div className="image-upload-zone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/></svg><label htmlFor={`${id}-file`}>Seleccionar imagen de mi equipo</label><input ref={input} id={`${id}-file`} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} aria-describedby={`${id}-help`} aria-invalid={Boolean(error)}/><small>{file?file.name:'JPG, PNG o WebP · máximo 5 MB'}</small></div>{file&&<button type="button" className="text-link image-remove" onClick={()=>switchMode('file')}>Quitar imagen seleccionada</button>}</>:<><label htmlFor={`${id}-url`}>Enlace público de la imagen</label><input id={`${id}-url`} name="image_url" type="url" value={url} onChange={event=>{setUrl(event.target.value);validate(event.target);}} maxLength={2048} placeholder="https://ejemplo.com/imagen.jpg" aria-describedby={`${id}-help`} aria-invalid={Boolean(error)}/></>}
      <p id={`${id}-help`} className="market-help">{mode==='file'?'La imagen se subirá al guardar o publicar y será accesible públicamente. Utiliza solo fotografías que puedas compartir, también si guardas un borrador.':'Usa un enlace público HTTPS a una imagen que tengas permiso de utilizar.'} Sin imagen, mostraremos una ilustración de la categoría.</p>
      {error&&<p className="image-field-error" role="alert">{error}</p>}
    </div>
    {mode==='file'&&preview?<figure className="auction-media auction-media--preview"><img src={preview} alt="Vista previa de la imagen seleccionada" width="960" height="640"/></figure>:<AuctionImage url={mode==='url'?url:null} title="Vista previa del requerimiento" category={category} variant="preview"/>}
  </div>;
}
