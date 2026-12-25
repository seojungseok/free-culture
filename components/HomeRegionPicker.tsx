import Link from 'next/link';

export default function HomeRegionPicker({regions}:{regions:{name:string;href:string}[]}){
 return <nav aria-labelledby="home-region-title" className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-6 lg:px-8">
  <h2 id="home-region-title" className="mb-4 scroll-mt-24 border-t border-slate-200 pt-6 text-lg font-bold tracking-tight text-ink">전국 지역별 나들이</h2>
  <div data-region-primary className="grid grid-cols-3 gap-2 sm:grid-cols-6">
   {[{name:'전체',href:'/places'},...regions].map(({name,href})=>
    <Link key={name} href={href} prefetch={false} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-50 text-sm font-semibold text-slate-700 transition-colors first:bg-blue-50 first:text-brandblue hover:bg-blue-100 hover:text-brandblue focus-visible:outline-2 focus-visible:outline-blue-600">{name}</Link>)}
  </div>
 </nav>;
}
