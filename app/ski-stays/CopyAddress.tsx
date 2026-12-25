'use client';
import {useState} from 'react';

export default function CopyAddress({value}:{value:string}){
 const [label,setLabel]=useState('주소 복사');
 return <button type="button" aria-live="polite" onClick={async()=>{
  try{await navigator.clipboard.writeText(value);setLabel('복사 완료')}
  catch{setLabel('주소를 직접 선택해 복사하세요')}
 }}>{label}</button>
}
