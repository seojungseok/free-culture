import Arcade from '@/components/arcade/Arcade'
import Link from 'next/link';
import TripPuzzle from '@/components/TripPuzzle';
export const metadata={title:'여행 사진 짝 맞추기',description:'두 장씩 열어 같은 여행지를 찾으세요. 더 적은 횟수로 모두 찾으면 기록이 바뀝니다.',alternates:{canonical:'/game/slot'}};
export default function GamePage(){return <Arcade id="slot"><Classic/></Arcade>}
function Classic(){
 return <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
   <div className="mx-auto max-w-md">
    <Link href="/game" className="text-teal-200">← 모임 게임 전체</Link>
    <h1 className="mt-7 text-3xl font-black">여행 사진 짝 맞추기</h1>
    <p className="mt-3 leading-7 text-slate-300">두 장씩 열어 같은 여행지를 찾으세요. 더 적은 횟수로 모두 찾으면 기록이 바뀝니다.</p>
    <TripPuzzle mode="slot"/>
    <p className="mt-7 text-sm leading-6 text-slate-300">친구와 번갈아 한 판씩 해 보세요. 최고 기록은 이 기기에만 저장됩니다.</p>
   </div>
 </div>;
}
