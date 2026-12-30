// @ts-nocheck
'use client';
import React,{useEffect,useId,useState} from 'react';
import {COUNTRIES,getCountry,nationalPhone,composePhoneInput,phoneCountry} from '@/lib/shared/countryPhone';

/**
 * Controlled telephone control. onChange receives a "+"-prefixed E.164 number when
 * valid and a partial international string during typing. Validate with normalizePhone
 * on submit; don't persist partial strings. onCountryChange is ISO country alpha-2.
 * Phone selection NEVER changes the vendor's business country or billing currency.
 */
export function CountryPhoneInput({
 value='',onChange=(_v: any)=>{},country,onCountryChange,required=false,disabled=false,
 placeholder='Phone number',id,name,label='Mobile number',className='',inputProps={},countrySelectProps={},...rest
}: any){
 const generatedId=useId(),fieldId=id||generatedId,initial=getCountry(country||phoneCountry(value,'IN')).iso2;
 const [internal,setInternal]=useState(initial);
 const controlledCountry=country!==undefined&&typeof onCountryChange==='function';
 const selected=getCountry(controlledCountry?country:internal).iso2;
 const metadata=getCountry(selected);
 useEffect(()=>{
   if(!controlledCountry&&country!==undefined)setInternal(getCountry(country).iso2);
 },[country,controlledCountry]);
 useEffect(()=>{
   if(!controlledCountry&&typeof value==='string'&&(value.startsWith('+')||value.startsWith('00'))){
     const inferred=phoneCountry(value,internal);
     if(inferred!==internal&&getCountry(inferred).callingCode)setInternal(inferred);
   }
 },[value,controlledCountry,internal]);
 const changeCountry=(iso)=>{if(iso===selected)return;setInternal(iso);onCountryChange?.(iso)};
 function selectCountry(event){
   const iso=event.target.value,next=getCountry(iso);
   if(!next.callingCode)return;
   const existingCountry=phoneCountry(value,selected);
   const local=nationalPhone(value,existingCountry);
   changeCountry(iso);
   onChange(local?composePhoneInput(local.startsWith('+')?local.slice(1):local,iso):'');
 }
 function edit(event){
   const raw=event.target.value.trim();
   if(!raw){onChange('');return}
   // Ignore unsupported extension letters or arbitrary punctuation rather than silently
   // folding them into a different number. Arabic/Indic digits are handled by the model.
   if(!/^\+?[\p{Nd}\s().\-]*$/u.test(raw))return;
   let iso=selected;
   if(raw.startsWith('+')||raw.startsWith('00')){
      const inferred=phoneCountry(raw,selected);
      if(getCountry(inferred).callingCode&&inferred!==selected){iso=inferred;changeCountry(inferred);}
   }
   onChange(composePhoneInput(raw,iso))
 }
 let text=nationalPhone(value,selected);
 if(!text&&value==='+' )text='+';
 const countryAria=countrySelectProps['aria-label']||'Phone country code';
 const inputAria=inputProps['aria-label']||rest['aria-label']||(label||'Phone number');
 // A native select is accessible with keyboard/search and does not require an online
 // flags package. Rare ISO territories without dedicated phone metadata remain listed
 // but cannot be selected for telephone input.
 return <div className={'country-phone-input '+className} style={{minWidth:0,width:'100%'}}>
   {label&&<label htmlFor={fieldId} style={{display:'block',marginBottom:6,fontWeight:700,fontSize:13}}>{label}{required?' *':''}</label>}
   <div style={{display:'flex',alignItems:'stretch',flexWrap:'wrap',gap:6}}>
    <select {...countrySelectProps} aria-label={countryAria} id={fieldId+'-country'} value={selected} onChange={selectCountry} disabled={disabled} style={{minWidth:0,maxWidth:'100%',flex:'1 1 134px',width:150,minHeight:44,padding:'7px 9px',border:'1px solid var(--border,#d5e3dc)',borderRadius:10,background:'var(--paper,#fff)',color:'inherit',font:'inherit',...countrySelectProps.style}}>
      {COUNTRIES.map(c=><option key={c.iso2} value={c.iso2} disabled={!c.callingCode}>{c.flag} {c.name} {c.callingCode?'(+'+c.callingCode+')':'(no dedicated code)'}</option>)}
    </select>
    <input {...rest} {...inputProps} id={fieldId} name={name} type="tel" inputMode="tel" autoComplete={inputProps.autoComplete||rest.autoComplete||'tel-national'} aria-label={inputAria} placeholder={placeholder} required={required} disabled={disabled||!metadata.callingCode} value={text} onChange={edit} maxLength={inputProps.maxLength||28} style={{minWidth:0,maxWidth:'100%',flex:'2 1 155px',minHeight:44,padding:'8px 10px',border:'1px solid var(--border,#d5e3dc)',borderRadius:10,background:'var(--paper,#fff)',color:'inherit',font:'inherit',...rest.style,...inputProps.style}}/>
   </div>
 </div>
}
export default CountryPhoneInput;
