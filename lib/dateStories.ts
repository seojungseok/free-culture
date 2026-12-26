import stories from "@/data/date-stories.json";

export const themes = {
  water: {name:"물가 산책", description:"바닷길부터 호숫가까지, 둘이 걷고 싶은 곳을 골라보세요."},
  garden: {name:"정원과 숲", description:"나무와 꽃 사이로 걷다가 쉬어 갈 곳을 찾아보세요."},
} as const;
export type Theme = keyof typeof themes;
type Stop = {id:string; title:string; addr:string; image:string; href:string; distKm:number};
export type Story = {
  id:string; theme:Theme; title:string; lead:string; area:string; city:string;
  cafe:Stop; park:Stop; food:Stop;
  sections:{heading:string;text:string}[];
  sources:{label:string;url:string}[];
};
export const dateStories = stories as Story[];
export const dateHref = (s:Story) => "/date/guide/"+s.theme+"-"+s.id;
export const themeHref = (theme:Theme) => "/date/theme/"+theme;
