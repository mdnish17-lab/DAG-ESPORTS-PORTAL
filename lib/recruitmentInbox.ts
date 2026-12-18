export const REQUEST_STATUSES=['pending','reviewing','reviewed','accepted','declined','archived'] as const;
export type RequestStatus=typeof REQUEST_STATUSES[number];
export const STATUS_LABELS:Record<RequestStatus,string>={pending:'New',reviewing:'Reviewing',reviewed:'Reviewed',accepted:'Accepted',declined:'Declined',archived:'Archived'};
export const INBOX_FILTERS=[
 {id:'active',label:'Active inbox'}, {id:'all',label:'All'}, {id:'new',label:'New'}, {id:'reviewed',label:'Reviewed'}, {id:'accepted',label:'Accepted'}, {id:'declined',label:'Declined'}, {id:'archived',label:'Archived'}
] as const;
export function isRequestStatus(value:string):value is RequestStatus{return REQUEST_STATUSES.some(s=>s===value);}
export const APPLICATION_KINDS=['recruitment','manager','coach'];
export const KIND_FILTERS=[{id:'all',label:'Everyone',kinds:APPLICATION_KINDS},{id:'player',label:'Players',kinds:['recruitment']},{id:'manager',label:'Managers',kinds:['manager']},{id:'coach',label:'Coaches',kinds:['coach']}] as const;
