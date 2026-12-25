'use client';
import { useEffect, useState } from 'react';
export function RecapImage({year,lines}:{year:string;lines:string[]}) {
  const [message,setMessage]=useState('');
  const [file,setFile]=useState<File|null>(null);
  useEffect(()=>{
    let active=true;
    async function prepare() {
    try {
      await document.fonts.ready;
      if (!active) return;
      const canvas=document.createElement('canvas');
      canvas.width=1080; canvas.height=1350;
      const ctx=canvas.getContext('2d');
      if(!ctx) throw Error();
      ctx.fillStyle='#090e14';ctx.fillRect(0,0,1080,1350);
      ctx.fillStyle='#72e6c3';ctx.font='700 46px Poppins, sans-serif';ctx.fillText('Biblibox Wrapped',80,150);
      ctx.fillStyle='#f5f8fb';ctx.font='800 144px Poppins, sans-serif';ctx.fillText(year,80,375);
      ctx.font='500 44px Poppins, sans-serif';lines.forEach((line,i)=>ctx.fillText(line,80,520+100*i,920));
      const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve));
      if(!blob) throw Error();
      const file=new File([blob],'biblibox-'+year+'.png',{type:'image/png'});
      if(active) setFile(file);
    } catch { if(active) setMessage('Could not prepare the recap image. Reload to try again.'); }
    }
    void prepare();
    return ()=>{active=false;};
  },[year,lines]);
  async function download(share:boolean) {
    if(!file) return;
    setMessage('');
    try {
      if(share && navigator.share && navigator.canShare?.({files:[file]})) {
        await navigator.share({files:[file]});
        setMessage('Recap shared.');
        return;
      }
      const url=URL.createObjectURL(file);
      const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
      setMessage(share ? 'Sharing is unavailable in this browser. Your recap was downloaded.' : 'Recap image downloaded.');
    } catch(error) {if(!(error instanceof DOMException && error.name==='AbortError')) setMessage('Could not export the recap image.');}
  }
  return <div className="form-links"><button className="button" disabled={!file} onClick={()=>download(false)}>Download recap</button><button className="button secondary" disabled={!file} onClick={()=>download(true)}>Share recap</button><p role="status">{message}</p></div>;
}
