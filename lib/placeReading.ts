// Use phrases from the current description, never infer amenities from the category.
const topics = [
  "코엑스|컨벤션|전시회|콘퍼런스|세미나|미디어 아트|홀로그램|전광판",
  "기념관|추모비|추모공원|기념탑|독립운동가|순국|순직|임시정부|독립선언|항일운동|민주화운동|의병|의거|광복|국회|의사당",
  "산봉우리|산자락|능선|등산|정상부|암벽|약수터|등산객|억새밭|모래사장|숲속길|야생동물|생태학습장|생태관찰|철새도래지|억새군락|둘레길",
  "한옥마을|생활사|생활용품|농기구|민속품|유적|옛 터|사적지|불교|불상|법회|석등|서당|향교|학문|학자|서적|고문서|국보|보물|봉수대|산성|전설|설화",
  "상가|가로수길|골목길|골목|거리문화|상점가|공구|산업용품|전문점|상권|백화점|패션|공예|도예|수공예|조각|회화|미디어아트|한국화|서양화|판화|조형물",
  "자연관찰로|생태연못|습초지|철새|습지|생태계|야생화|숲속|자생식물|수생식물|갈대밭|억새|수목원|식물원|단풍|벚꽃|진달래|철쭉|연꽃|소나무숲|소나무 숲|편백나무|수변공원|생태공원",
  "둘레길|산책로|등산로|탐방로|숲길|데크길|자전거도로|자전거길|전망대|전망쉼터|출렁다리|계단|산책길|오솔길|전망|야경|일출|일몰|낙조|경관|절경",
  "한강|안양천|중심광장|하천|폭포|계곡|기암괴석|절벽|호수|연못|해변|해수욕장|백사장|갯벌|방파제|바닷가|수평선|오션뷰|바다|저수지|분수대|정원|광장",
  "전통가옥|고택|한옥|사랑채|안채|대웅전|석탑|목조|건축물|건축양식|성곽|성벽|궁궐|사찰|유적지|문화유산|고종|명성황후|경복궁|왕비|생활공간|서원|석불|불상|법당|대웅보전|누각|석조|정원|기념비|유물|문화재|고려시대|조선시대|일제강점기|한국전쟁|독립운동|근현대사",
  "기획전시|상설전시|체험전시|전시실|유품|회화|서예|문학작품|현대미술|작가|소설|기록물|자료관|박물관|미술관|기획전|특별전|상설전|전시관|전시장|소장품|미술품|도자기|조각품|공예품|사진전|영상실|전시물|작품|전시",
  "어린이자료실|종합자료실|열람실|자료실|독서실|독서|도서관|북카페|도서|강의실|교육실|세미나실|강당|강좌|문화센터",
  "대공연장|소공연장|공연장|콘서트홀|음악회|뮤지컬|오페라|연극|국악|클래식|콘서트|극장|무대|공연|영화관|상영관|영화|음악",
  "체험 프로그램|체험활동|체험학습|체험장|전통놀이|민속놀이|해설사|해설 프로그램|교육 프로그램|교육프로그램|문화 프로그램|문화프로그램|문화행사|축제|공방|놀이기구|놀이터|수족관|동물원|놀이시설|놀이공원|테마파크|프로그램",
  "오토캠핑장|자동차야영장|일반야영장|캠핑 사이트|캠핑사이트|글램핑|카라반|야영장|텐트|데크|파쇄석|잔디밭|피크닉|캠핑장|펜션|방갈로|반려견|반려동물",
  "수영장|물놀이장|수상레저|수상스키|래프팅|카약|서핑|스노클링|체육관|운동장|축구장|야구장|테니스장|농구장|골프장|골프|볼링장|빙상장|스키장|눈썰매장|클라이밍|낚시|승마|자전거|트레킹|걷기|암벽|실내체육관|스포츠센터|헬스장|스포츠|운동시설|체육시설|체력단련",
  "사우나|찜질방|온천|한증막|마사지|전통시장|먹거리|맛집|쇼핑|편집숍|패션|카페|레스토랑|음식점|상점|쇼핑몰|특산물",
  "편의시설|부대시설|샤워실|개수대|취사장|매점|휴게실|주차장|화장실|대중교통|지하철|버스정류장|입장료|이용료|사전 예약|예약제"
].map(words=>new RegExp(words,'gu'));

const context:[RegExp,string][]=[
 [/이름이|명칭이|라 불리|라고 불리|이름을 따/,"이름의 유래"],
 [/복원|복구|재건|중건/,"복원과 변천"],
 [/조성되|조성한|조성하/,"조성 배경"],
 [/건립|창건|세워|지어진/,"건립 배경"],
 [/설립/,"설립 배경"],
 [/개관|개장|문을 열/,"문을 연 배경"],
 [/유래|이름을 따|불리게|지명은/,"이름에 담긴 이야기"],
 [/보존|발굴|역사적|역사를|당시|시대에/,"역사와 변천"],
 [/위치|자리 잡|자리하|인근|주변|떨어져/,"위치와 주변 환경"],
 [/이용|운영|예약|대여/,"이용 안내"],
];
function heading(body:string, title:string, used:Set<string>){
 if(/순교/.test(body)&&/순교|성지|천주교/.test(title)&&!used.has("순교")){
   used.add("순교");
   return body.includes("박해")?"박해와 순교의 역사":"순교의 기록";
 }
 if(/순례/.test(body)&&!used.has("순례")){
   used.add("순례");
   return "순례길에서 만나는 장소";
 }
 const year=body.match(/(?:^|\s)((?:1[0-9]{3}|[5-9][0-9]{2})년(?: \d{1,2}월(?: \d{1,2}일)?)?)/)?.[1];
 if(year && /의거|항일|독립운동|시위|폭탄|전투|사건|전쟁/.test(body) && !used.has(year)){
   used.add(year);
   return year+"의 기록";
 }
 const candidates=topics.map(pattern=>{
   const found=[...body.matchAll(pattern)].filter(m=>!title.includes(m[0]) &&
     /^(?:$|[^가-힣]|에서|으로|부터|에는|까지|들이|마다|처럼|뿐|[의을를이가은는와과에도로인만][^가-힣]|이다|이며|이고|이라|이었|으로서)/u.test(body.slice(m.index!+m[0].length)));
   const terms=[...new Set(found.map(m=>m[0]))].filter(t=>!found.some(f=>f[0]!==t && f[0].includes(t)));
   return {terms,score:terms.length?Math.min(found.length,4)+Math.min(terms.length,2)*2-found[0].index!/body.length:0};
 }).sort((a,b)=>b.score-a.score);
 for(const {terms} of candidates){
   const [a,b]=terms.filter(t=>!used.has(t));
   if(!a)continue;
   if(!b && /^(순직|순국|화장실|주차장|취사장|샤워실|개수대|매점|계단|버스정류장|편의시설|카페|휴게실)$/.test(a) && body.length>85)continue;
   used.add(a);
   if(!b){
     if(a==="산책로" && body.includes("걷"))return "산책로를 따라 걷기";
     if(a==="유물" && body.includes("전시"))return "전시된 유물";
     if(a==="일제강점기" && body.includes("복원"))return "일제강점기 이후의 변화";
     if(a==="전시실" && body.includes("층"))return "전시실 구성";
     const single:Record<string,string>={전시:"전시 내용",공연:"공연 안내",프로그램:"주요 프로그램",주차장:"주차장",도서:"도서와 자료",체험장:"체험 공간",강좌:"강좌 안내",조선시대:"조선시대 이야기",전망:"주변 풍경",경관:"주변 경관",독서:"독서 공간",문화재:"문화재 이야기",작품:"작품 소개",캠핑장:"캠핑장 구성",사찰:"사찰 이야기",시설:"시설 안내"};
     return single[a] || a;
   }
   used.add(b);
   return a+((a.charCodeAt(a.length-1)-44032)%28?"과 ":"와 ")+b;
 }
 if(body.includes("이름") && /유래|불리|따서/.test(body) && !used.has("이름의 유래")){
   used.add("이름의 유래");return "이름의 유래";
 }
 const theme=context.find(([re,name])=>re.test(body)&&!used.has(name))?.[1];
 if(theme){used.add(theme);return theme;}
 return undefined;
}

export function placeReading(text:string,title:string){
 const sentences=text.trim().split(/(?<=[다요죠음함됨임][.!?])\s+(?=\S)/u);
 const lead=sentences.length>1 && sentences[0].length>=12 && sentences[0].length<=175 && !/^[※*#]/.test(sentences[0]) ? sentences.shift() : undefined;
 const blocks:string[]=[];
 let paragraph="",n=0;
 for(const sentence of sentences){
   if(paragraph && (n>=3 || paragraph.length+sentence.length>190 && paragraph.length>65)){
     blocks.push(paragraph);paragraph="";n=0;
   }
   paragraph+=(paragraph?" ":"")+sentence;n++;
 }
 if(paragraph)blocks.push(paragraph);
 const used=new Set<string>();
 const groups:{heading:string;paragraphs:string[]}[]=[];
 for(let i=0;i<blocks.length;i++){
   const previous=groups[groups.length-1];
   const body=blocks[i];
   const short=previous && (body.length<65 || previous.paragraphs.join(" ").length<105);
   const name=short?undefined:heading(body,title,used);
   if(previous && !name)previous.paragraphs.push(body);
   else groups.push({heading:name || title+" 이야기",paragraphs:[body]});
 }
 return {lead,groups};
}

// Preserve editorial headings and images. Personalize only stock discovery prompts.
export function placeArticleHeadings(content:string,title:string){
 const used=new Set<string>();
 return content.replace(/^## (어떤 곳인가요|볼거리·즐길거리|무엇을 볼 수 있나요)[ \t]*\r?$/gm,
   (line:string,prompt:string,offset:number)=>{
     if(prompt==="어떤 곳인가요")return "## "+title+", 어떤 곳인가요?";
     const body=content.slice(offset+line.length).split(/^## /m,1)[0];
     const topic=heading(body,title,used);
     const specific=topic && /[와과] /.test(topic) && !context.some(([,label])=>label===topic);
     return "## "+(specific ? topic : title+"의 볼거리와 즐길거리");
   });
}
