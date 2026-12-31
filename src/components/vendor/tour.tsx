// @ts-nocheck
'use client';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {LayoutDashboard,ShoppingCart,Layers3,ReceiptText,ChartNoAxesCombined,Settings,Plus,Minus,Search,ArrowUpRight,ChevronDown,ChevronRight,Menu,X,Check,CheckCircle2,AlertCircle,Coffee,CupSoda,Croissant,Cookie,Sandwich,Utensils,Package,ShoppingBasket,Milk,Scissors,Shirt,Smartphone,Wrench,Wallet,IndianRupee,Users,TrendingUp,Download,Printer,MessageCircle,Copy,QrCode,CreditCard,Clock,Boxes,SquarePen,Trash2,RefreshCw,Info,ArrowLeft,Phone,ShieldCheck,CalendarDays,Banknote,ListFilter,Tag,Store,FileText,Mic,Sparkles,Send,Volume2,Bot,MessageSquare,StopCircle,Gamepad2,Monitor,Timer} from 'lucide-react';
import {BUSINESS_TYPES,PAYMENTS,money,cents,day,uid,sampleProducts,initialState,calculate,recordOrder,aggregate,filterOrders,receiptText,saveCSV,whatsappLink,receiptShareMessage,upiPaymentURI,vendorStatus,vendorMonth,sessionCharge,categoryList,categoryPlan,prepareMonthlyFees,loyaltyPhone,rewardProgress,rewardQuote,rewardBillTotals,rewardPendingOrder,adminCustomerRows,voicePrefs,normalizeAssistantCommand,assistantCatalogItems,wholesaleUnit,validateWholesaleQuantity,MAX_WHOLESALE_QUANTITY,completePendingGroupBill,orderCustomerEntries} from '@/lib/shared/model';
import {NAV,ICONS,NICHE,orderTypes,defaultOrderType,CATALOG_WORDS,catalogWords,PAY_ICONS,periods} from '@/lib/shared/config';
import {Brand,Btn,Empty,Status,SectionHeader,Metric,DateFilter,useDialogLock,Modal} from '@/components/shared/ui';

function workspaceTour(type){
 const label=catalogWords(type)[0];
 return [
 {page:'dashboard',title:'Welcome to your workspace',body:'Start here to see sales, total orders, customers and repeat purchases. Use the date filter to check any period.',location:'Overview / Home'},
 {page:'catalog',title:`Set up your ${label.toLowerCase()}`,body:`Create a category, then add ${catalogWords(type)[1]}s with prices and availability. Your saved catalog is used for every bill.`,location:label},
 ...(type==='Restaurants'?[{page:'tables',title:'Manage dine-in tables',body:'Create a table, save orders separately, and prepare its bill when guests finish.',location:'Tables'}]:[]),
 ...(type==='Game centers'?[{page:'sessions',title:'Start a gaming session',body:'Choose a station and start a single or group timer. End the session to prepare a combined bill.',location:'Sessions'}]:[]),
 {page:'pos',title:'Create a bill',body:'Choose items, review quantity, discount and GST, enter customer details, then select the payment method. Payment is only recorded when you confirm.',location:type==='Game centers'?'New bill':'New order / Bill'},
 {page:'orders',title:'Track every order',body:'Find bills by date or customer. Check Paid and Pending status, and open a receipt to record an outstanding payment.',location:'Order bills / Orders'},
 {page:'invoices',title:'Invoices and auditing',body:'Open invoice records, select bills, export the audit worksheet or download and share a PDF receipt.',location:'Invoices (menu)'},
 {page:'customers',title:'Know your customers',body:'Customer names and mobile numbers from bills appear here along with purchase history.',location:'Customers (menu)'},
 {page:'rewards',title:'Reward repeat visits',body:'Create your own discounts, free items or credits. Eligible customers get a reward option at checkout.',location:'Rewards & credits (menu)'},
 {page:'reports',title:'Understand your sales',body:'Review daily sales, top products, payment channels, customer retention and inventory reports.',location:'Reports'},
 {page:'settings',settings:'tax',title:'Customize GST and receipts',body:'Set your GST rate, included or excluded prices, invoice details, and review link. Your defaults apply to new bills.',location:'Settings → GST & receipts'},
 {page:'settings',settings:'upi',title:'Set up payment QR',body:'Upload your own reusable UPI QR image. Show it at checkout with the exact bill amount; verify receipt manually.',location:'Settings → UPI payment setup'},
 {page:'assistant',title:'HYNOX Voice AI (Coming soon)',body:'Voice-guided billing, natural-language sales queries, and automated order drafts are planned for a future update. For now, use New order, Customers, and Reports directly.',location:'Voice assistant / AI button'},
 {page:'settings',settings:'support',title:'Reach customer support',body:'Raise a ticket if you need help. Check the ticket status and HYNOX replies here.',location:'Settings → Customer support'}
 ]
}

function GuidedTour({name,steps,index,onNext,onBack,onClose}){
 const step=steps[index],last=index===steps.length-1;
 return createPortal(<aside className="guided-tour" role="region" aria-label="Workspace guided tour"><div className="tour-top"><span className="tour-tag"><Sparkles size={17}/> WORKSPACE TOUR</span><button className="icon-btn tour-close" aria-label="Close tour" onClick={onClose}><X size={19}/></button></div><div className="tour-progress"><span style={{width:`${(index+1)/steps.length*100}%`}}/></div><div className="tour-step-line"><span>STEP {index+1} OF {steps.length}</span><span>{name}</span></div><h2>{step.title}</h2><div className="tour-location"><ChevronRight size={15}/> {step.location}</div><p>{step.body}</p><div className="tour-footer"><button className="text-btn" onClick={onClose}>Skip tour</button><div>{index>0&&<Btn variant="secondary" onClick={onBack}>Back</Btn>}<Btn icon={last?CheckCircle2:ChevronRight} onClick={onNext}>{last?'Finish':'Next'}</Btn></div></div></aside>,document.body)
}

export {workspaceTour,GuidedTour};
