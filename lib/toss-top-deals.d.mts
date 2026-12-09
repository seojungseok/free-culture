import type {TossFeed, TossProduct} from './sharelink';
export const topDealGroups: {id:'all'|'snack'|'meal';label:string}[];
export function selectTopDeals(feed: TossFeed, now: number, options?: {isHome?:boolean}): TossProduct[];
export function topDealGroup(product: Pick<TossProduct,'name'>): 'snack'|'meal';
export function topDealPreparation(product: TossProduct): string;
export function topDealOption(product: TossProduct): string;

export function articleDealSelection(eligible:TossProduct[],title:string,preferredGroup:'meal'|'snack'):TossProduct[];
type FoodStock = NonNullable<TossFeed['foodStock']>;
type FoodLink = {id:number;name:string;image:string;href:string};
export function latestFoodStock(bundled:FoodStock,live:FoodStock|undefined,now:number): FoodStock;
export function selectFoodCards(deals:TossProduct[],catalog:FoodLink[],stock:FoodStock,options:{
 page:string;article:boolean;title:string;meals:boolean;products:TossProduct[];
}): (FoodLink & {regularPrice:number|null;deal:TossProduct|null})[];
