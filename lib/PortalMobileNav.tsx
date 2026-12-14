'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function PortalMobileNav(){
 const path=usePathname();
 if(path.startsWith('/management')||path.startsWith('/admin')||path.startsWith('/planner'))return null;
 const items=[['/','Home','M3 10 12 3l9 7v10H3z'],['/#dag-teams','Teams','M4 5h16v14H4z M8 9h8 M8 13h8'],['/#player-of-the-month','Awards','M8 3h8v6a4 4 0 0 1-8 0z M12 13v7 M7 21h10'],['/join','Join','M12 4v16 M4 12h16'],['/management','HQ','M4 4h16v16H4z M4 9h16 M10 9v11']];
 return <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-[80] grid grid-cols-5 border-t border-white/15 bg-[#110e0e]/95 px-1 pt-1 pb-[max(.4rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">{items.map(([href,label,d])=><Link key={label} href={href} aria-current={path===href?'page':undefined} className={'flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[10px] font-bold '+(path===href?'text-red-300':'text-gray-300')}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>{label}</Link>)}</nav>;
}
