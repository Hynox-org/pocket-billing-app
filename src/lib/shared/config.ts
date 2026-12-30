// @ts-nocheck
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {LayoutDashboard,ShoppingCart,Layers3,ReceiptText,ChartNoAxesCombined,Settings,Plus,Minus,Search,ArrowUpRight,ChevronDown,ChevronRight,Menu,X,Check,CheckCircle2,AlertCircle,Coffee,CupSoda,Croissant,Cookie,Sandwich,Utensils,Package,ShoppingBasket,Milk,Scissors,Shirt,Smartphone,Wrench,Wallet,IndianRupee,Users,TrendingUp,Download,Printer,MessageCircle,Copy,QrCode,CreditCard,Clock,Boxes,SquarePen,Trash2,RefreshCw,Info,ArrowLeft,Phone,ShieldCheck,CalendarDays,Banknote,ListFilter,Tag,Store,FileText,Mic,Sparkles,Send,Volume2,Bot,MessageSquare,StopCircle,Gamepad2,Monitor,Timer} from 'lucide-react';
import {BUSINESS_TYPES,PAYMENTS,money,cents,day,uid,sampleProducts,initialState,calculate,recordOrder,aggregate,filterOrders,receiptText,saveCSV,whatsappLink,receiptShareMessage,upiPaymentURI,vendorStatus,vendorMonth,sessionCharge,categoryList,categoryPlan,prepareMonthlyFees,loyaltyPhone,rewardProgress,rewardQuote,rewardBillTotals,rewardPendingOrder,adminCustomerRows,voicePrefs,normalizeAssistantCommand,assistantCatalogItems,wholesaleUnit,validateWholesaleQuantity,MAX_WHOLESALE_QUANTITY,completePendingGroupBill,orderCustomerEntries} from '@/lib/shared/model';

const NAV=[['dashboard','Overview',LayoutDashboard],['pos','New order',ShoppingCart],['catalog','Products & menu',Layers3],['orders','Order bills',ReceiptText],['invoices','Invoices',FileText],['customers','Customers',Users],['rewards','Rewards & credits',Tag],['reports','Reports',ChartNoAxesCombined],['assistant','Voice assistant',Bot],['settings','Settings',Settings]];

const ICONS={Coffee,CupSoda,Croissant,Cookie,Sandwich,Utensils,Package,ShoppingBasket,Milk,Scissors,Shirt,Smartphone,Wrench,Gamepad2};

const NICHE={ 'Cafés & coffee shops':{mode:'food',label:'Menu items',contexts:['Dine-in','Takeaway'],field:'Table / token'}, Restaurants:{mode:'food',label:'Menu items',contexts:['Dine-in','Takeaway','Delivery'],field:'Table / token'}, 'Tea shops':{mode:'food',label:'Tea & snacks',contexts:['Counter','Takeaway'],field:'Token'}, Bakeries:{mode:'food',label:'Bakery items',contexts:['Counter','Pre-order'],field:'Pickup reference'}, 'Food trucks':{mode:'food',label:'Food menu',contexts:['Counter','Takeaway'],field:'Order token'}, 'Boutiques & clothing':{mode:'retail',label:'Clothing & variants',contexts:['In-store sale','Pickup','Delivery'],field:'Size / variant',productFields:['Size','Colour']}, 'Electronics & mobile':{mode:'retail',label:'Devices & accessories',contexts:['Counter sale','Pickup','Delivery'],field:'Serial / IMEI',productFields:['Model / variant','Warranty']}, 'Salons & beauty':{mode:'service',label:'Services',contexts:['Walk-in','Appointment'],field:'Staff / appointment',productFields:['Duration','Service notes']}, 'Small service businesses':{mode:'service',label:'Services',contexts:['Walk-in','Appointment','On-site service'],field:'Job / appointment',productFields:['Duration','Service notes']}, 'Game centers':{mode:'service',label:'Products & extras',contexts:['Counter sale','Gaming session','Gaming group'],field:'Station reference'}, 'Wholesale businesses':{mode:'retail',label:'Bulk inventory',contexts:['Wholesale order','Pickup','Delivery'],field:'Buyer / reference',productFields:['Pack size','Unit']}, 'Retail shops':{mode:'retail',label:'Retail products',contexts:['Counter sale','Pickup','Delivery'],field:'Counter reference'}, 'Grocery stores':{mode:'retail',label:'Grocery items',contexts:['In-store sale','Pickup','Delivery'],field:'Counter reference',productFields:['Unit / pack','Brand']} };

const orderTypes=profile=>(NICHE[profile.type]||NICHE['Retail shops']).contexts||['Counter sale','Delivery'];

const defaultOrderType=profile=>orderTypes(profile).includes(profile.defaultOrderType)?profile.defaultOrderType:orderTypes(profile)[0];

const CATALOG_WORDS={
 'Cafés & coffee shops':['Menu','menu item','Menu items','Menu & pricing'],
 Restaurants:['Menu','menu item','Menu items','Menu & pricing'],
 'Tea shops':['Tea & snacks','menu item','Tea & snack items','Menu & pricing'],
 Bakeries:['Bakery','bakery item','Bakery items','Bakery catalog'],
 'Food trucks':['Food menu','menu item','Food menu items','Food menu & pricing'],
 'Grocery stores':['Inventory','grocery item','Grocery items','Grocery inventory'],
 'Retail shops':['Inventory','product','Retail products','Retail inventory'],
 'Wholesale businesses':['Inventory','bulk item','Bulk inventory','Wholesale inventory'],
 'Boutiques & clothing':['Clothing','clothing item','Clothing & variants','Clothing catalog'],
 'Electronics & mobile':['Devices','device / accessory','Devices & accessories','Device catalog'],
 'Salons & beauty':['Services','service','Services','Services & pricing'],
 'Small service businesses':['Services','service','Services','Services & pricing'],
 'Game centers':['Stations','station / item','Stations & extras','Gaming stations & extras']
};

const catalogWords=type=>CATALOG_WORDS[type]||CATALOG_WORDS['Retail shops'];

const PAY_ICONS={Cash:Banknote,Card:CreditCard,'UPI / QR':QrCode,'Pay Later':Clock};

const periods=['All time','Today','Yesterday','Last 7 days','This month','Custom'];

export {NAV,ICONS,NICHE,orderTypes,defaultOrderType,CATALOG_WORDS,catalogWords,PAY_ICONS,periods};
