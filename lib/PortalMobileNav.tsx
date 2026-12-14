'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
const items=[['/','Home','M3 10 12 3l9 7v10H3z'],['/#dag-teams','Teams','M4 5h16v14H4z M8 9h8 M8 13h8'],['/#player-of-the-month','Awards','M8 3h8v6a4 4 0 0 1-8 0z M12 13v7 M7 21h10'],['/join','Join','M12 4v16 M4 12h16'],['/management','HQ','M4 4h16v16H4z M4 9h16 M10 9v11']];
export default function PortalMobileNav(){
 const path=usePathname();
 const [hash,setHash]=useState('');
 useEffect(()=>{const sync=()=>setHash(window.location.hash);sync();window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);return()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);};},[path]);
 if(path.startsWith('/management')||path.startsWith('/admin')||path.startsWith('/planner'))return null;
 return <nav aria-label="Mobile navigation" className="dag-mobile-nav fixed inset-x-0 bottom-0 z-[80] grid grid-cols-5 border-t border-white/15 bg-[#110e0e] pt-1 md:hidden">{items.map(([href,label,d])=>{
 const active=path==='/'?(href==='/#dag-teams'?hash==='#dag-teams':href==='/#player-of-the-month'?hash==='#player-of-the-month'||hash==='#dag-hall-of-fame':href==='/'&& !['#dag-teams','#player-of-the-month','#dag-hall-of-fame'].includes(hash)):href!=='/'&&!href.includes('#')&&path.startsWith(href);
 return <Link key={label} href={href} onClick={()=>{if(path==='/')setHash(href.includes('#')?'#'+href.split('#')[1]:'');}} aria-current={active?'page':undefined} className={'flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-bold focus-visible:outline-2 focus-visible:outline-red-300 '+(active?'bg-red-500/10 text-red-300':'text-gray-300')}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>{label}</Link>;
 })}</nav>;
}
