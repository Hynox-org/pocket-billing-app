// @ts-nocheck
'use client';
import React from 'react';
import {Wallet,CalendarDays} from 'lucide-react';
import {Metric} from '@/components/shared/ui';
import {money,day} from '@/lib/shared/model';
import {BusinessOperations} from './BusinessOperations';
import {businessFeatures} from '@/lib/shared/BusinessOperationsModel';
export function FinanceReport({data,setData,notify,blocked}){
 const expenses=businessFeatures(data).expenses,today=day(new Date()),month=today.slice(0,7),sum=rows=>rows.reduce((n,r)=>n+(r.amount||0),0);
 return <div className="finance-report" style={{display:'grid',gridTemplateColumns:'minmax(0,1fr)',minWidth:0,gap:12}}><section className="panel" style={{padding:14,minWidth:0}}><h2>Expenses</h2><div className="metrics" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,200px),1fr))'}}><Metric label="Today’s expenses" icon={Wallet} value={money(sum(expenses.filter(e=>e.occurredOn===today)))} detail="Recorded today"/><Metric label="This month's expenses" icon={CalendarDays} value={money(sum(expenses.filter(e=>e.occurredOn.slice(0,7)===month)))} detail={month}/></div><p className="tiny-note">Manual expense amounts only. No profit/loss or payment reconciliation.</p></section><section style={{minWidth:0}}><h3>Add expense</h3><BusinessOperations data={data} setData={setData} notify={notify} blocked={blocked} sections={['expenses']} compact/></section></div>
}
