// @ts-nocheck
'use client';
import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {ShoppingCart,Settings,X,CheckCircle2,MessageCircle,QrCode,Trash2} from 'lucide-react';
import {money,day,whatsappLink,receiptShareMessage} from '@/lib/shared/model';
import {api,STORAGE_MODE} from '@/lib/api';
import {Brand,Btn,Status,useDialogLock} from '@/components/shared/ui';
import {RewardCheckout} from './rewards';

function QRPanel({total,profile,compact=false,goSettings}){
 const src=validQRImage(profile.upiQRImage)?profile.upiQRImage:'';
 return <div className={`qr-panel ${compact?'compact':''}`}><div><div className="eyebrow"><i/> UPI PAYMENT</div><strong>{money(total)}</strong><p>{profile.name} · Amount to pay</p></div>{src?<><img className="uploaded-upi-qr" alt="Uploaded vendor UPI QR code" src={src}/><p className="muted-text">Scan the vendor's reusable QR with your UPI app. Verify the payee, enter the bill amount shown above, and pay. If a different amount appears, stop and verify it with the cashier. The cashier records receipt manually after verifying the payment.</p></>:<><p className="muted-text">No UPI QR image uploaded yet. Add your official reusable receiving QR in Settings.</p>{goSettings&&<Btn variant="secondary" icon={Settings} onClick={goSettings}>Set up UPI QR</Btn>}</>}</div>
}

function validQRImage(value){return typeof value==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)&&value.length<=730000}

function UPIImageField({profile,set,notify}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function upload(e){const file=e.target.files?.[0];e.target.value='';if(!file)return;setError('');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>512*1024){setError('Choose a PNG, JPEG or WebP QR image under 512 KB.');return}setBusy(true);
 try{const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
 if(!validQRImage(url))throw new Error('Unsupported image.');await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>img.naturalWidth>=120&&img.naturalHeight>=120?resolve():reject(new Error('Image too small'));img.onerror=reject;img.src=url});
 set('upiQRImage',url);notify('QR image ready. Save settings to use it at checkout.');
 }catch{setError('Could not read the image. Choose a clear QR image at least 120 × 120 pixels.')}finally{setBusy(false)}}
 return <div className="upi-upload"><h3>Upload your UPI QR code</h3><p>Use the reusable receiving QR from your own payment app or bank, not a temporary or fixed-amount QR. The image is shown unchanged at checkout.</p><label className="field"><span>QR image (PNG, JPG or WebP)</span><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload UPI QR image" onChange={upload} disabled={busy}/></label>{error&&<p role="alert" className="error">{error}</p>}{busy&&<p>Reading image…</p>}{validQRImage(profile.upiQRImage)&&<div className="qr-upload-preview"><img alt="Saved UPI QR preview" src={profile.upiQRImage}/><Btn variant="secondary" icon={Trash2} onClick={()=>set('upiQRImage','')}>Remove QR image</Btn></div>}<p className="tiny-note">The uploaded QR image is stored with your business account. A QR upload is not proof of merchant approval or a verified payment.</p></div>
}

const receiptLinkCache=new Map();

function Receipt({data,applyReward,order,onClose,notify,markPaid,payingId=null,goSettings,onResumeGroup,readOnly=false}){
 useDialogLock(onClose);
 const [showReceiptQR,setShowReceiptQR]=useState(false);
 const [receivedMethod,setReceivedMethod]=useState(order.method==='Pay Later'?'Cash':order.method);
 const cacheKey=`${order.id}:${order.status}:${order.phone||''}`;
 const [shareLink,setShareLink]=useState(()=>receiptLinkCache.get(cacheKey)||null);
 const [shareLoading,setShareLoading]=useState(()=>STORAGE_MODE==='api'&&!receiptLinkCache.has(cacheKey));

 useEffect(()=>{
  let active=true;
  if(STORAGE_MODE!=='api'){
   const fallback=whatsappLink(order)||`https://wa.me/?text=${encodeURIComponent(receiptShareMessage(order))}`;
   setShareLink({whatsappUrl:fallback,hasPhone:Boolean(whatsappLink(order)),url:''});
   setShareLoading(false);
   return;
  }
  const cached=receiptLinkCache.get(cacheKey);
  if(cached){
   setShareLink(cached);
   setShareLoading(false);
   return;
  }
  setShareLoading(true);
  setShareLink(null);
  api(`/api/vendor/receipt-link?orderId=${encodeURIComponent(order.id)}`)
   .then(res=>{receiptLinkCache.set(cacheKey,res);if(active)setShareLink(res)})
   .catch(()=>{
    if(!active)return;
    const fallback=whatsappLink(order)||`https://wa.me/?text=${encodeURIComponent(receiptShareMessage(order))}`;
    setShareLink({whatsappUrl:fallback,hasPhone:Boolean(whatsappLink(order)),url:''});
   })
   .finally(()=>{if(active)setShareLoading(false)});
  return()=>{active=false};
 },[order.id,cacheKey]);

 return createPortal(
  <div className="modal-backdrop portal-backdrop" onClick={onClose}>
   <section role="dialog" aria-modal="true" aria-label="Order receipt" className="modal portal-modal receipt-modal" onClick={e=>e.stopPropagation()}>
    <div className="modal-head">
     <div>
      <div className="eyebrow"><i/> ORDER CREATED</div>
      <h2>{order.id} <Status v={order.status}/></h2>
      <p>Saved to billing history</p>
      {order.tableId&&<p>{order.reference} · Staff: {order.staffHandlers?.join(', ')||order.preparedBy||'Counter'}{order.paidBy?' · Paid by '+order.paidBy:''}</p>}
     </div>
     <button className="icon-btn" aria-label="Close receipt" onClick={onClose}><X/></button>
    </div>
    <div className="modal-body receipt-body">
     <div className="receipt-layout">
      <article className={"paper print-"+(["58","80"].includes(data.profile.printWidth)?data.profile.printWidth:"a4")} id="print-receipt">
       <div className="receipt-brand"><Brand/><div className="demo-pill">RECEIPT</div></div>
       <h2>{order.profile.name}</h2>
       <p>{order.profile.branch} · {new Date(order.createdAt).toLocaleString('en-IN')}</p>
       {order.profile.showGST&&order.profile.gstin&&<p>GSTIN: {order.profile.gstin}</p>}
       <div className="receipt-meta"><span>Bill {order.id}</span><span>{order.customer}</span></div>
       {order.reference&&<p>{order.orderType} · {order.reference}</p>}
       {order.groupPlayers?.length>0&&<p>{order.groupPlayers.length} players · one combined group payment</p>}
       {order.items.map((i,idx)=><div className="receipt-row" key={i.id+'-'+idx}><span>{i.name} × {i.qty}{i.unit?' '+i.unit:''}</span><strong>{money(i.price*i.qty)}</strong></div>)}
       <div className="receipt-totals">
        <div className="receipt-row"><span>{order.taxMode==='inclusive'?'Subtotal (GST included)':'Subtotal'}</span><span>{money(order.subtotal)}</span></div>
        <div className="receipt-row"><span>{order.reward?`Reward: ${order.reward.label}`:'Discount'}</span><span>−{money(order.discount)}</span></div>
        <div className="receipt-row"><span>Taxable value</span><span>{money(order.taxable)}</span></div>
        <div className="receipt-row"><span>{order.profile.taxLabel} ({order.rate}%){order.taxMode==='inclusive'?' included':' added'}</span><span>{money(order.tax)}</span></div>
        <div className="receipt-row total"><span>Total</span><strong>{money(order.total)}</strong></div>
        <div className="receipt-row"><span>{order.method}</span><Status v={order.status}/></div>
       </div>
       <p className="thanks">
        Thank you for visiting!<br/>
        {order.profile.showReview&&/^https:\/\//i.test(order.profile.reviewURL||'')&&<><a href={order.profile.reviewURL} target="_blank" rel="noreferrer">Review us on Google</a><br/></>}
        {order.profile.showVendorLink&&/^https:\/\//i.test(order.profile.vendorLink||'')&&<><a href={order.profile.vendorLink} target="_blank" rel="noreferrer">Visit us</a><br/></>}
        <small>Verify tax requirements before issuing a tax invoice</small><br/>
        <strong>Powered by HYNOX</strong>
       </p>
      </article>
      <aside className="receipt-actions">
       {!readOnly&&order.status==='Pending'&&order.items.some(i=>i.groupSession)&&<Btn icon={ShoppingCart} onClick={onResumeGroup}>Continue group checkout</Btn>}
       {!readOnly&&order.status==='Pending'&&!order.reward&&<RewardCheckout data={data} draft={order} onApply={applyReward}/>}
       {(order.status==='Pending'&&(order.method==='UPI / QR'||receivedMethod==='UPI / QR'))&&<Btn icon={QrCode} variant="secondary" onClick={()=>setShowReceiptQR(v=>!v)}>Show payment QR</Btn>}
       {showReceiptQR&&order.status==='Pending'&&<QRPanel total={order.total} profile={data.profile} orderId={order.id} compact goSettings={goSettings}/>}
       <h3>Share receipt</h3>
       <p>Opens WhatsApp in a new tab with a direct link to this receipt. Your customer can open it in any browser and download it as a PDF.</p>
       {shareLoading||!shareLink?.whatsappUrl?(
        <button type="button" className="btn primary" disabled>Preparing WhatsApp link…</button>
       ):(
        <a className="btn primary whatsapp-open" href={shareLink.whatsappUrl} target="_blank" rel="noopener noreferrer">
         <MessageCircle size={18}/>
         <span>Share on WhatsApp</span>
        </a>
       )}
       {shareLink&&!shareLink.hasPhone&&(
        <p className="tiny-note">No customer phone was recorded — you will choose the contact inside WhatsApp.</p>
       )}
       {!readOnly&&order.status==='Pending'&&(
        <>
         <label className="field">
          <span>Received payment method</span>
          <select aria-label="Received payment method" value={receivedMethod} onChange={e=>setReceivedMethod(e.target.value)}>
           {['Cash','Card','UPI / QR'].map(x=><option key={x}>{x}</option>)}
          </select>
         </label>
         <Btn icon={CheckCircle2} variant="secondary" loading={payingId===order.id} loadingText="Recording…" onClick={()=>markPaid(order.id,receivedMethod)}>Record payment received</Btn>
        </>
       )}
      </aside>
     </div>
    </div>
    <div className="modal-footer fixed-modal-footer"><Btn variant="secondary" onClick={onClose}>Done</Btn></div>
   </section>
  </div>,
  document.body
 );
}

function downloadPDFFile(file){
 const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name||'invoice.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}

async function downloadReceiptPDF(order){const doc=await makeReceiptPDF(order);downloadPDFFile(new File([doc.output('blob')],`${order.id}-invoice.pdf`,{type:'application/pdf'}))}

async function shareReceipt(order,file,notify,onFallback){
 if(!file){notify('Invoice PDF is not ready yet.');return}
 const payload={title:`Invoice ${order.id}`,text:receiptShareMessage(order),files:[file]};
 let native=false;try{native=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare(payload)}catch{}
 if(native){try{await navigator.share(payload);notify('Share sheet completed. Check WhatsApp to confirm the message yourself.');return}catch(e){if(e.name==='AbortError'){notify('Share cancelled. Invoice has not been sent.');return}onFallback();notify('This browser could not hand files to WhatsApp. Open Pocket Billing in your regular phone browser, or download the PDF and attach it manually.');return}}
 onFallback();
 const chat=whatsappLink(order);if(chat){try{window.open(chat,'_blank','noopener,noreferrer')}catch{}}
 downloadPDFFile(file);notify(chat?'PDF download requested. If WhatsApp did not open, tap Open customer chat below; attach the PDF manually.':'PDF download requested. Choose your customer in WhatsApp manually.')
}

async function makeReceiptPDF(order){
 const {jsPDF}=await import('jspdf');
 const W=80,pad=5,left=pad,right=W-pad,mid=W/2,contentW=W-pad*2;
 const p=order.profile||{};
 const amt=paise=>(Number(paise||0)/100).toFixed(2);
 const dateObj=new Date(order.createdAt);
 const dateStr=Number.isNaN(dateObj.getTime())?day(order.createdAt):dateObj.toLocaleDateString('en-IN',{day:'2-digit',month:'2-digit',year:'numeric'});
 const timeStr=Number.isNaN(dateObj.getTime())?'':dateObj.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:true}).toUpperCase();
 const items=Array.isArray(order.items)?order.items:[];
 const addr=[p.address,p.city,p.state,p.postal].filter(Boolean).join(', ');
 const refParts=[order.orderType,order.reference].filter(Boolean).join(' - ');
 const hasReview=p.showReview&&/^https:\/\//i.test(p.reviewURL||'');
 const hasVendor=p.showVendorLink&&/^https:\/\//i.test(p.vendorLink||'')&&p.vendorLink!==p.reviewURL;

 // Measure wrapped text first so the 80mm thermal receipt height fits tightly with no dead space
 const probe=new jsPDF({unit:'mm',format:[W,200]});
 probe.setFont('courier','bold');
 probe.setFontSize(13);
 const storeLines=probe.splitTextToSize(String(p.name||'STORE').toUpperCase(),contentW);
 probe.setFont('courier','normal');
 probe.setFontSize(7.5);
 const addrLines=addr?probe.splitTextToSize(addr,contentW):[];
 const itemLines=items.map(i=>{
  probe.setFont('courier','normal');
  probe.setFontSize(7.8);
  return probe.splitTextToSize(String(i.name||'Item'),33);
 });
 const reviewLines=hasReview?probe.splitTextToSize(String(p.reviewURL),contentW):[];
 const vendorLines=hasVendor?probe.splitTextToSize(String(p.vendorLink),contentW):[];

 const calcH=
  8+
  storeLines.length*5.2+
  (p.branch?4:0)+
  addrLines.length*3.4+
  (p.showGST&&p.gstin?4:0)+
  6+
  4.2*2+
  (order.customer?4.2:0)+
  (order.phone?4.2:0)+
  (refParts?4.2:0)+
  (order.groupPlayersCount>0?4.2:0)+
  4+
  5.5+
  itemLines.reduce((sum,lines)=>sum+Math.max(4.4,lines.length*3.8)+1,0)+
  6+
  4.2*3+
  (order.discount>0?4.2:0)+
  11+
  6.5+
  14+
  (hasReview?4+reviewLines.length*3.4:0)+
  (hasVendor?4+vendorLines.length*3.4:0)+
  10;

 const doc=new jsPDF({unit:'mm',format:[W,Math.max(95,Math.ceil(calcH))]});
 const drawDashed=(yy)=>{
  doc.setDrawColor(0);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([1,0.9],0);
  doc.line(left,yy,right,yy);
  doc.setLineDashPattern([],0);
 };
 const drawDouble=(yy)=>{
  doc.setDrawColor(0);
  doc.setLineWidth(0.25);
  doc.line(left,yy,right,yy);
  doc.line(left,yy+0.9,right,yy+0.9);
 };

 let y=9;
 doc.setTextColor(0);

 // Store header
 doc.setFont('courier','bold');
 doc.setFontSize(13);
 doc.text(storeLines,mid,y,{align:'center'});
 y+=storeLines.length*5.2-0.6;

 doc.setFont('courier','normal');
 doc.setFontSize(7.5);
 if(p.branch){
  doc.text(String(p.branch),mid,y,{align:'center'});
  y+=3.8;
 }
 if(addrLines.length){
  doc.text(addrLines,mid,y,{align:'center'});
  y+=addrLines.length*3.4;
 }
 if(p.showGST&&p.gstin){
  doc.setFont('courier','bold');
  doc.text(`GSTIN: ${p.gstin}`,mid,y,{align:'center'});
  doc.setFont('courier','normal');
  y+=3.8;
 }

 y+=1.2;
 drawDashed(y);
 y+=4.5;

 // Bill metadata
 doc.setFontSize(7.6);
 doc.setFont('courier','bold');
 doc.text(`BILL: ${order.id}`,left,y);
 doc.text(String(order.status||'PAID').toUpperCase(),right,y,{align:'right'});
 y+=4;

 doc.setFont('courier','normal');
 doc.text(`DATE: ${dateStr}${timeStr?'  '+timeStr:''}`,left,y);
 y+=4;

 if(order.customer){
  doc.text(`CUST: ${String(order.customer).slice(0,30)}`,left,y);
  y+=4;
 }
 if(order.phone){
  doc.text(`PH  : ${String(order.phone).slice(0,22)}`,left,y);
  y+=4;
 }
 if(refParts){
  doc.text(`REF : ${refParts.slice(0,32)}`,left,y);
  y+=4;
 }
 if(order.groupPlayersCount>0){
  doc.text(`GRP : ${order.groupPlayersCount} players`,left,y);
  y+=4;
 }

 y+=0.5;
 drawDashed(y);
 y+=4;

 // Columns header
 const xQty=44.5,xRate=59,xAmt=right;
 doc.setFont('courier','bold');
 doc.setFontSize(7.4);
 doc.text('ITEM',left,y);
 doc.text('QTY',xQty,y,{align:'right'});
 doc.text('RATE',xRate,y,{align:'right'});
 doc.text('AMT',xAmt,y,{align:'right'});
 y+=1.8;
 drawDashed(y);
 y+=4.2;

 // Line items
 doc.setFont('courier','normal');
 doc.setFontSize(7.8);
 items.forEach((item,idx)=>{
  const lines=itemLines[idx];
  doc.text(lines,left,y);
  const qtyText=`${item.qty}${item.unit?' '+String(item.unit).slice(0,5):''}`;
  doc.text(qtyText,xQty,y,{align:'right'});
  doc.text(amt(item.price),xRate,y,{align:'right'});
  doc.text(amt(item.qty*item.price),xAmt,y,{align:'right'});
  y+=Math.max(4.4,lines.length*3.8)+0.8;
 });

 y+=0.6;
 drawDashed(y);
 y+=4.2;

 // Totals
 const row=(label,value,bold=false)=>{
  doc.setFont('courier',bold?'bold':'normal');
  doc.setFontSize(bold?8.2:7.8);
  doc.text(label,left,y);
  doc.text(value,right,y,{align:'right'});
  y+=4.1;
 };
 row(order.taxMode==='inclusive'?'Subtotal (incl. GST)':'Subtotal',amt(order.subtotal));
 if(order.discount>0){
  row(order.reward?`Reward (${String(order.reward.label).slice(0,18)})`:'Discount',`-${amt(order.discount)}`);
 }
 row('Taxable value',amt(order.taxable));
 row(`${p.taxLabel||'GST'} (${order.rate||0}%)${order.taxMode==='inclusive'?' incl.':''}`,amt(order.tax));

 y+=0.5;
 drawDouble(y);
 y+=5.8;

 doc.setFont('courier','bold');
 doc.setFontSize(11.5);
 doc.text('TOTAL (Rs.)',left,y);
 doc.text(amt(order.total),right,y,{align:'right'});
 y+=2.2;
 drawDouble(y);
 y+=5.5;

 // Payment line
 doc.setFont('courier','bold');
 doc.setFontSize(7.8);
 doc.text(`PAYMENT: ${String(order.method||'Cash').toUpperCase()}`,left,y);
 doc.text(`[${String(order.status||'PAID').toUpperCase()}]`,right,y,{align:'right'});
 y+=3.5;
 drawDashed(y);
 y+=5.5;

 // Footer
 doc.setFont('courier','bold');
 doc.setFontSize(7.8);
 doc.text('THANK YOU! VISIT AGAIN',mid,y,{align:'center'});
 y+=4.2;

 doc.setFont('courier','normal');
 doc.setFontSize(6.6);
 if(hasReview){
  doc.text('Review us:',mid,y,{align:'center'});
  y+=3.2;
  doc.text(reviewLines,mid,y,{align:'center'});
  y+=reviewLines.length*3.2+1;
 }
 if(hasVendor){
  doc.text('Visit us:',mid,y,{align:'center'});
  y+=3.2;
  doc.text(vendorLines,mid,y,{align:'center'});
  y+=vendorLines.length*3.2+1;
 }

 doc.setTextColor(70);
 doc.text('This is a computer-generated receipt.',mid,y,{align:'center'});
 y+=3.3;
 doc.text('Powered by HYNOX',mid,y,{align:'center'});

 return doc;
}

export {QRPanel,validQRImage,UPIImageField,Receipt,downloadPDFFile,downloadReceiptPDF,shareReceipt,makeReceiptPDF};
