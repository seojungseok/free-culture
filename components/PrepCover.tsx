import Image from './PrepStaticImage';
import type {PrepImage} from '@/lib/weekend-prep/types';

/** Every guide cover uses real HTML lettering, never text painted by image AI. */
export default function PrepCover({photo,label,priority=false,eager=false,sizes='(max-width: 640px) 100vw, 800px'}:{photo:PrepImage;label:string;priority?:boolean;eager?:boolean;sizes?:string}){
 return <div className="prep-cover">
  <Image src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} sizes={sizes} priority={priority||eager} fetchPriority={priority?'high':undefined}/>
  {priority?<strong className="prep-cover-title">{label}</strong>:<span className="camp-dish-label">{label}</span>}
 </div>;
}
