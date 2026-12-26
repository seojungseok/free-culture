import Arcade from '@/components/arcade/Arcade'
import Link from 'next/link';
import TripPuzzle from '@/components/TripPuzzle';
export const metadata={title:'배낭 기억하기',description:'여행 짐 여섯 가지를 5초 동안 기억하고 섞여 있는 9개 중 다시 골라 배낭을 채우세요.',alternates:{canonical:'/game/russian'}};
export default function GamePage(){return <Arcade id="russian"><Classic/></Arcade>}
function Classic(){
 return <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
   <div className="mx-auto max-w-md">
    <Link href="/game" className="text-teal-200">← 모임 게임 전체</Link>
    <h1 className="mt-7 text-3xl font-black">배낭 기억하기</h1>
    <p className="mt-3 leading-7 text-slate-300">불이 들어온 순서대로 준비물을 눌러 보세요. 한 단계씩 물건이 추가됩니다.</p>
    <TripPuzzle mode="russian"/>
    <p className="mt-7 text-sm leading-6 text-slate-300">친구와 번갈아 한 판씩 해 보세요. 최고 기록은 이 기기에만 저장됩니다.</p>
   </div>
 </div>;
}
