export const REQUEST_STATUSES=['pending','tryout','accepted','archived'] as const;
export type RequestStatus=typeof REQUEST_STATUSES[number];
export const STATUS_LABELS:Record<RequestStatus,string>={pending:'New',tryout:'Tryout',accepted:'Accepted',archived:'Archived'};
/** Statuses a reviewer can choose. "Removed" is not stored: it deletes the application. */
export const STATUS_CHOICES=['tryout','accepted','archived'] as const;
export const INBOX_FILTERS=[
 {id:'active',label:'Active'}, {id:'new',label:'New'}, {id:'tryout',label:'Tryout'}, {id:'accepted',label:'Accepted'}, {id:'archived',label:'Archived'}, {id:'all',label:'All'}
] as const;
export function isRequestStatus(value:string):value is RequestStatus{return REQUEST_STATUSES.some(s=>s===value);}
export const APPLICATION_KINDS=['recruitment','manager','coach'];
export const INBOX_TABS=[{id:'players',label:'Players',icon:'🎮',kinds:['recruitment']},{id:'management',label:'Management',icon:'🛡️',kinds:['manager','coach']}] as const;
export type InboxTab=typeof INBOX_TABS[number]['id'];
export const STATUS_COLOURS:Record<RequestStatus,string>={pending:'#ffc94a',tryout:'#60a5fa',accepted:'#4ade80',archived:'#737373'};

/** "18 Dec 2026, 11:42 am" in Malaysia time. */
export function sentAt(iso:string):string{
 return new Date(iso).toLocaleString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true});
}
/** "just now", "5 min ago", "2 hours ago", "yesterday", "3 days ago", "2 weeks ago", then the date. */
export function timeAgo(iso:string,now:Date=new Date()):string{
 const m=Math.max(0,Math.round((now.getTime()-new Date(iso).getTime())/60000));
 if(m<1)return 'just now';
 if(m<60)return m+' min ago';
 const h=Math.round(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');
 const d=Math.round(h/24);if(d===1)return 'yesterday';if(d<14)return d+' days ago';
 const w=Math.round(d/7);if(d<60)return w+' weeks ago';
 return new Date(iso).toLocaleDateString('en-GB',{timeZone:'Asia/Kuala_Lumpur',day:'numeric',month:'short',year:'numeric'});
}
