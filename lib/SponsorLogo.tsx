import RemoteImage from './RemoteImage';
export default function SponsorLogo({name,src,small=false}:{name:string;src?:string|null;small?:boolean}){
 return <div className={'mx-auto flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-400/50 bg-[#100d0d] '+(small?'size-16 p-2':'size-24 p-4 sm:size-32 sm:p-5')}><RemoteImage src={src} alt={name+' logo'} width={256} height={256} className="h-full w-full object-contain" fallback={<span className="text-center text-lg font-black text-amber-300">{name.slice(0,2).toUpperCase()}</span>}/></div>;
}
