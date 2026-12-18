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
export const KIND_FILTERS=[{id:'all',label:'Everyone',kinds:APPLICATION_KINDS},{id:'player',label:'Players',kinds:['recruitment']},{id:'manager',label:'Managers',kinds:['manager']},{id:'coach',label:'Coaches',kinds:['coach']}] as const;
