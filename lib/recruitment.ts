export const RANK_GROUPS = [
 {label:'Warrior',ranks:['Warrior III','Warrior II','Warrior I']},
 {label:'Elite',ranks:['Elite III','Elite II','Elite I']},
 {label:'Master',ranks:['Master IV','Master III','Master II','Master I']},
 {label:'Grandmaster',ranks:['Grandmaster V','Grandmaster IV','Grandmaster III','Grandmaster II','Grandmaster I']},
 {label:'Epic',ranks:['Epic V','Epic IV','Epic III','Epic II','Epic I']},
 {label:'Legend',ranks:['Legend V','Legend IV','Legend III','Legend II','Legend I']},
 {label:'Mythic and above',ranks:['Mythic','Mythical Honor','Mythical Glory','Mythical Immortal']},
];
export const MLBB_RANKS=RANK_GROUPS.flatMap(g=>g.ranks);
export const PLAYER_ROLES=['Jungler','Midlaner','Roamer','Goldlaner','Explaner','Flex'];
export const HERO_PHOTO_LIMIT=1;
export const PHOTO_CHAR_LIMIT=140000;
export function malaysiaToday(){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=(type:string)=>parts.find(p=>p.type===type)?.value??'';
 return part('year')+'-'+part('month')+'-'+part('day');
}
export function ageFromBirthDate(value:string,today=malaysiaToday()):number|null{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'0001-01-01'||value>today)return null;
 const d=new Date(value+'T00:00:00Z');
 if(Number.isNaN(d.getTime())||d.toISOString().slice(0,10)!==value)return null;
 return Number(today.slice(0,4))-Number(value.slice(0,4))-(today.slice(5)<value.slice(5)?1:0);
}
export function validApplicationPhoto(value:string){
 return value.length<=PHOTO_CHAR_LIMIT && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value);
}
