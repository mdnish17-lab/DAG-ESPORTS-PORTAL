'use client';

import Image from 'next/image';
import { useState } from 'react';

export default function SponsorLogo({name,src,small=false}:{name:string;src?:string|null;small?:boolean}){
 const url=src?.trim()??'';
 const [loaded,setLoaded]=useState<{url:string;square:boolean}|null>(null);
 const [failed,setFailed]=useState('');
 const square=loaded?.url===url&&loaded.square;
 return <div className={'mx-auto flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-400/50 bg-[#100d0d] '+(small?'size-16':'size-24 sm:size-32')}>
  {url&&failed!==url?<Image key={url} src={url} alt={name+' logo'} width={256} height={256} unoptimized loading="lazy"
   onLoad={e=>{const img=e.currentTarget;const ratio=img.naturalWidth/img.naturalHeight;setLoaded({url,square:ratio>=0.95&&ratio<=1.05});}}
   onError={()=>setFailed(url)}
   className={'block h-full w-full rounded-full object-contain '+(square?'p-0':'p-[15%]')}
   />:<span className="text-center text-lg font-black text-amber-300">{name.slice(0,2).toUpperCase()}</span>}
 </div>;
}
