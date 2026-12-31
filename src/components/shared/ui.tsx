// @ts-nocheck
'use client';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {LayoutDashboard,ShoppingCart,Layers3,ReceiptText,ChartNoAxesCombined,Settings,Plus,Minus,Search,ArrowUpRight,ChevronDown,ChevronRight,Menu,X,Check,CheckCircle2,AlertCircle,Coffee,CupSoda,Croissant,Cookie,Sandwich,Utensils,Package,ShoppingBasket,Milk,Scissors,Shirt,Smartphone,Wrench,Wallet,IndianRupee,Users,TrendingUp,Download,Printer,MessageCircle,Copy,QrCode,CreditCard,Clock,Boxes,SquarePen,Trash2,RefreshCw,Info,ArrowLeft,Phone,ShieldCheck,CalendarDays,Banknote,ListFilter,Tag,Store,FileText,Mic,Sparkles,Send,Volume2,Bot,MessageSquare,StopCircle,Gamepad2,Monitor,Timer} from 'lucide-react';
import {BUSINESS_TYPES,PAYMENTS,money,cents,day,uid,sampleProducts,initialState,calculate,recordOrder,aggregate,filterOrders,receiptText,saveCSV,whatsappLink,receiptShareMessage,upiPaymentURI,vendorStatus,vendorMonth,sessionCharge,categoryList,categoryPlan,prepareMonthlyFees,loyaltyPhone,rewardProgress,rewardQuote,rewardBillTotals,rewardPendingOrder,adminCustomerRows,voicePrefs,normalizeAssistantCommand,assistantCatalogItems,wholesaleUnit,validateWholesaleQuantity,MAX_WHOLESALE_QUANTITY,completePendingGroupBill,orderCustomerEntries} from '@/lib/shared/model';
import {periods} from '@/lib/shared/config';

function Brand(){return <div className="brand"><svg width="35" height="35" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#087f5b"/><path d="M10 9v16m14-16v16M10 17l7-4 7 4" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg><span>Pocket <b>Billing</b><small>AI-ASSISTED POS · BY HYNOX</small></span></div>}

function Btn({children,icon:Icon,onClick,variant='primary',className='',loading=false,loadingText,disabled,...props}: any){
 const isDisabled=Boolean(disabled||loading);
 return <button className={`btn ${variant} ${loading?'is-loading':''} ${className}`} type="button" onClick={isDisabled?undefined:onClick} disabled={isDisabled} aria-busy={loading||undefined} {...props}>{loading?<span className="btn-spinner" aria-hidden="true"/>:Icon&&<Icon size={17}/>}<span>{loading&&loadingText?loadingText:children}</span></button>;
}

function Empty({icon:Icon=ShoppingCart,title,detail,children}){return <div className="empty"><span className="empty-icon"><Icon size={28}/></span><strong>{title}</strong><p>{detail}</p>{children}</div>}

function Status({v}){return <span className={`status ${v==='Paid'||v==='Active'||v==='Received'||v==='Resolved'?'good':v==='Pending'||v==='Open'||v==='In progress'||v==='Failed'?'warn':'muted'}`}>{v==='Paid'&&<Check size={12}/>} {v}</span>}

function SectionHeader({tag,title,description,actions}){return <header className="section-head"><div><div className="eyebrow"><i/>{tag}</div><h1>{title}</h1><p>{description}</p></div><div className="head-actions">{actions}</div></header>}

function Metric({label,value,icon:Icon,detail}){return <div className="metric panel"><div className="metric-top"><span>{label}</span><b><Icon size={19}/></b></div><strong>{value}</strong><small>{detail}</small></div>}

function DateFilter({period,setPeriod,start,setStart,end,setEnd,choices=periods}){return <div className="date-filter"><select aria-label="Date range" value={period} onChange={e=>setPeriod(e.target.value)}>{choices.map(x=><option key={x}>{x}</option>)}</select>{period==='Custom'&&<><input type="date" aria-label="From date" value={start} onChange={e=>setStart(e.target.value)}/><input type="date" aria-label="To date" value={end} onChange={e=>setEnd(e.target.value)}/></>}</div>}

let dialogLocks=0,originalOverflow='';

function useDialogLock(onClose){
 const ref=useRef(onClose);ref.current=onClose;
 useEffect(()=>{if(dialogLocks++===0){originalOverflow=document.body.style.overflow;document.body.style.overflow='hidden'}const handle=e=>{if(e.key==='Escape')ref.current?.()};document.addEventListener('keydown',handle);return()=>{document.removeEventListener('keydown',handle);dialogLocks=Math.max(0,dialogLocks-1);if(!dialogLocks)document.body.style.overflow=originalOverflow}},[])
}

function Modal({title,subtitle,onClose,children,footer,className=''}){useDialogLock(onClose);return createPortal(<div className="modal-backdrop portal-backdrop" onClick={onClose}><section role="dialog" aria-modal="true" aria-label={title} className={`modal portal-modal ${className}`} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="icon-btn" aria-label="Close dialog" onClick={onClose}><X/></button></div><div className="modal-body">{children}</div>{footer&&<div className="modal-footer fixed-modal-footer">{footer}</div>}</section></div>,document.body)}

export {Brand,Btn,Empty,Status,SectionHeader,Metric,DateFilter,useDialogLock,Modal};
