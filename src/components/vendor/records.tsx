// @ts-nocheck
'use client';
import { FinanceReport } from './FinanceReport';
import React, { useState } from 'react';
import {
  Plus,
  Search,
  ChevronRight,
  IndianRupee,
  ReceiptText,
  TrendingUp,
  Download,
  FileText,
  Users,
  RefreshCw,
  Info,
  Wallet,
  Layers3,
  Boxes,
  Banknote,
  Printer,
  ChartNoAxesCombined,
} from 'lucide-react';
import {
  PAYMENTS,
  money,
  day,
  aggregate,
  filterOrders,
  saveCSV,
  orderCustomerEntries,
} from '@/lib/shared/model';
import { businessFeatures } from '@/lib/shared/BusinessOperationsModel';
import {
  Btn,
  Empty,
  Status,
  SectionHeader,
  Metric,
  DateFilter,
  Modal,
} from '@/components/shared/ui';

const num = (paise) => Number((Number(paise || 0) / 100).toFixed(2));

const orderRows = (orders) => [
  [
    'Bill ID',
    'Date',
    'Customer',
    'Phone',
    'Payment method',
    'Status',
    'Subtotal INR',
    'Discount INR',
    'Taxable INR',
    'Tax rate %',
    'Tax INR',
    'Total INR',
    'GSTIN (merchant)',
  ],
  ...orders.map((o) => [
    o.id,
    day(o.createdAt),
    o.customer,
    o.phone,
    o.method,
    o.status,
    num(o.subtotal),
    num(o.discount),
    num(o.taxable),
    o.rate,
    num(o.tax),
    num(o.total),
    o.profile?.gstin || '',
  ]),
];

const itemRows = (orders) => [
  [
    'Bill ID',
    'Date',
    'Product',
    'SKU/ID',
    'Category',
    'Quantity',
    'Unit price INR',
    'Gross line value INR',
    'Tax rate %',
    'Bill discount INR',
    'Bill tax INR',
  ],
  ...orders.flatMap((o) =>
    o.items.map((i) => [
      o.id,
      day(o.createdAt),
      i.name,
      i.id,
      i.category,
      i.qty,
      num(i.price),
      num(i.price * i.qty),
      o.rate,
      num(o.discount),
      num(o.tax),
    ])
  ),
];

function dateRangeBounds(period, start = '', end = '') {
  const now = new Date();
  const today = day(now);
  let from = '';
  let until = today;
  if (period === 'Today') from = today;
  else if (period === 'Yesterday') {
    const d = new Date(now);
    d.setDate(now.getDate() - 1);
    from = until = day(d);
  } else if (period === 'Last 7 days' || period === 'Last 30 days') {
    const d = new Date(now);
    d.setDate(now.getDate() - (period === 'Last 7 days' ? 6 : 29));
    from = day(d);
  } else if (period === 'This month') from = today.slice(0, 7) + '-01';
  else if (period === 'Custom') {
    from = start;
    until = end || today;
  } else if (period === 'All time') {
    return { from: '', until: '' };
  }
  return { from, until };
}

function inDateRange(isoOrDate, period, start = '', end = '') {
  const { from, until } = dateRangeBounds(period, start, end);
  if (!from && !until) return true;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(isoOrDate || ''))
    ? String(isoOrDate)
    : day(isoOrDate);
  return (!from || d >= from) && (!until || d <= until);
}

function Orders({ data, setReceiptId, newOrder, invoices = false }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');
  const [period, setPeriod] = useState('All time');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [selected, setSelected] = useState([]);

  const filtered = filterOrders(data.orders, period, start, end).filter(
    (o) =>
      (status === 'All' || o.status === status || o.method === status) &&
      `${o.id} ${o.customer} ${o.phone} ${o.reference || ''} ${o.staffHandlers?.join(' ') || ''} ${o.paidBy || ''}`
        .toLowerCase()
        .includes(q.toLowerCase())
  );
  const a = aggregate(filtered);
  const chosen = filtered.filter((o) => selected.includes(o.id));
  const all = filtered.length > 0 && chosen.length === filtered.length;
  const todayStr = day(new Date());
  const exportRows = () =>
    saveCSV(
      `${invoices ? 'hynox-gst-audit' : 'hynox-order-bills'}-${todayStr}.csv`,
      orderRows(chosen.length ? chosen : filtered)
    );

  return (
    <>
      <SectionHeader
        tag={invoices ? 'INVOICE & AUDIT REGISTER' : 'TRANSACTIONS'}
        title={invoices ? 'Invoices' : 'Order bills'}
        description={
          invoices
            ? 'Select invoices for a consolidated GST audit worksheet. Confirm statutory GST invoice requirements with your accountant.'
            : 'Find, review and export customer order receipts.'
        }
        actions={
          <>
            <Btn icon={Download} variant="secondary" disabled={!filtered.length} onClick={exportRows}>
              Export {chosen.length ? chosen.length : 'CSV'}
            </Btn>
            <Btn icon={Plus} onClick={newOrder}>
              New order
            </Btn>
          </>
        }
      />
      <div className="metrics three">
        <Metric label="Filtered sales" value={money(a.total)} icon={IndianRupee} detail={`${money(a.paid)} recorded received`} />
        <Metric label="Matching bills" value={a.count} icon={ReceiptText} detail={`${chosen.length} selected`} />
        <Metric
          label={invoices ? 'Collected tax' : 'Average order value'}
          value={money(invoices ? a.tax : a.aov)}
          icon={invoices ? FileText : TrendingUp}
          detail={invoices ? 'Review before filing' : 'Per bill'}
        />
      </div>
      <div className="panel orders-panel">
        <div className="catalog-toolbar">
          <div className="search-wrap">
            <Search size={19} />
            <input aria-label="Search order bills" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bill, name or phone…" />
          </div>
          <select aria-label="Payment status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {['All', 'Paid', 'Pending', ...PAYMENTS].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <DateFilter {...{ period, setPeriod, start, setStart, end, setEnd }} />
        </div>
        <div className="selection-bar">
          <label className="check-label">
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => setSelected(e.target.checked ? filtered.map((o) => o.id) : [])}
            />{' '}
            Select all {filtered.length}
          </label>
          <span>{chosen.length} selected</span>
          {invoices && (
            <button
              className="text-btn"
              disabled={!filtered.length}
              onClick={() =>
                saveCSV(`hynox-itemized-audit-${todayStr}.csv`, itemRows(chosen.length ? chosen : filtered))
              }
            >
              <Download size={16} /> Itemized audit CSV
            </button>
          )}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Bill number</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Payment</th>
                {invoices && <th>Tax</th>}
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${o.id}`}
                      checked={selected.includes(o.id)}
                      onChange={(e) =>
                        setSelected((s) => (e.target.checked ? [...s, o.id] : s.filter((id) => id !== o.id)))
                      }
                    />
                  </td>
                  <td>
                    <b>{o.id}</b>
                    {o.tableId && (
                      <small style={{ display: 'block' }}>
                        {o.reference} · {o.staffHandlers?.join(', ') || o.preparedBy || 'Counter'}
                        {o.paidBy ? ' · Paid by ' + o.paidBy : ''}
                      </small>
                    )}
                  </td>
                  <td>
                    {new Date(o.createdAt).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </td>
                  <td>{o.customer}</td>
                  <td>{o.method}</td>
                  {invoices && <td>{money(o.tax)}</td>}
                  <td>
                    <b>{money(o.total)}</b>
                  </td>
                  <td>
                    <Status v={o.status} />
                  </td>
                  <td>
                    <button className="text-btn" onClick={() => setReceiptId(o.id)}>
                      Receipt <ChevronRight size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && (
          <Empty icon={FileText} title="No matching bills" detail="Create an order or adjust your filters.">
            <Btn onClick={newOrder}>Create order</Btn>
          </Empty>
        )}
      </div>
      {invoices && (
        <div className="notice">
          <Info size={20} />
          <div>
            <b>GST audit export</b>
            <p>
              Includes bill number, taxable value, rate, tax, discounts, order status and merchant GSTIN. Use as an
              audit worksheet; actual statutory filing formats and tax rules require validated production integration.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function Customers({ data, setReceiptId }) {
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState(null);
  const customers = aggregate(data.orders).customers.filter((c) =>
    `${c.name} ${c.phone}`.toLowerCase().includes(q.toLowerCase())
  );
  const detail = customers.find((c) => c.key === chosen);

  return (
    <>
      <SectionHeader
        tag="RELATIONSHIP MANAGEMENT"
        title="Customers"
        description="Customer details captured during billing, transaction history and repeat purchases."
        actions={
          <Btn
            icon={Download}
            variant="secondary"
            disabled={!customers.length}
            onClick={() =>
              saveCSV(`hynox-customers-${day(new Date())}.csv`, [
                ['Customer', 'Phone', 'Orders', 'Total INR'],
                ...customers.map((c) => [c.name, c.phone, c.count, num(c.total)]),
              ])
            }
          >
            Export customers
          </Btn>
        }
      />
      <div className="metrics three">
        <Metric label="Unique customers" value={customers.length} icon={Users} detail="Named or phone-linked buyers" />
        <Metric label="Repeat customers" value={customers.filter((c) => c.count > 1).length} icon={RefreshCw} detail="More than one transaction" />
        <Metric
          label="Customer sales"
          value={money(customers.reduce((n, c) => n + c.total, 0))}
          icon={IndianRupee}
          detail="Combined group bills allocated once across participants"
        />
      </div>
      <div className="panel orders-panel">
        <div className="catalog-toolbar">
          <div className="search-wrap">
            <Search size={19} />
            <input
              aria-label="Search customers"
              placeholder="Search customer name or phone number"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Billed / group share</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.key}>
                  <td>
                    <div className="cell-product">
                      <span>
                        <Users size={20} />
                      </span>
                      <b>{c.name}</b>
                    </div>
                  </td>
                  <td>{c.phone || 'Not recorded'}</td>
                  <td>{c.count}</td>
                  <td>
                    <b>{money(c.total)}</b>
                  </td>
                  <td>
                    <button className="text-btn" onClick={() => setChosen(c.key)}>
                      View history <ChevronRight size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!customers.length && (
          <Empty
            icon={Users}
            title="Customer details will appear here"
            detail="Enter a customer name or phone when creating an order."
          />
        )}
      </div>
      {detail && (
        <Modal
          title={detail.name}
          subtitle={`${detail.phone || 'No phone recorded'} · ${detail.count} orders · ${money(detail.total)}`}
          onClose={() => setChosen(null)}
        >
          {data.orders
            .filter((o) => orderCustomerEntries(o).some((e) => e.key === detail.key))
            .map((o) => (
              <button
                className="order-line"
                key={o.id}
                onClick={() => {
                  setChosen(null);
                  setReceiptId(o.id);
                }}
              >
                <b>{o.id}</b>
                <span>{day(o.createdAt)}</span>
                <strong>{money(o.total)}</strong>
                <ChevronRight size={18} />
              </button>
            ))}
        </Modal>
      )}
    </>
  );
}

const REPORTS = [
  ['revenue', 'Sales summary', IndianRupee, 'Billed sales, GST and recorded payments.'],
  ['expenses', 'Expenses', Wallet, 'Record expenses and view daily or monthly totals.'],
  ['volume', 'Order volume', ReceiptText, 'Day-wise order counts and average ticket.'],
  ['products', 'Product performance', Layers3, 'Units sold and revenue by product.'],
  ['payments', 'Payment channels', Wallet, 'Cash, card, UPI and pending balances.'],
  ['inventory', 'Inventory health', Boxes, 'Tracked quantity and stock alerts.'],
  ['customers', 'Customer retention', Users, 'Repeat customers and spending.'],
  ['audit', 'Audit log', FileText, 'Audit actions and changes.'],
];

function Reports({ data, setData, notify, blocked = false }) {
  const [period, setPeriod] = useState('All time');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [active, setActive] = useState('revenue');

  const orders = filterOrders(data.orders, period, start, end);
  const a = aggregate(orders);
  const days = Object.entries(
    orders.reduce((r, o) => {
      const k = day(o.createdAt);
      r[k] ??= [];
      r[k].push(o);
      return r;
    }, {})
  ).sort((x, y) => y[0].localeCompare(x[0]));

  let cols, rows, exportCols, exportRows;

  if (active === 'revenue') {
    cols = ['Date', 'Bills', 'Gross sales', 'Taxable value', 'Discount', 'Tax'];
    exportCols = ['Date', 'Bills', 'Gross sales INR', 'Taxable value INR', 'Discount INR', 'Tax INR'];
    const computed = days.map(([d, os]) => {
      const x = aggregate(os);
      const taxable = os.reduce((sum, o) => sum + Number(o.taxable || 0), 0);
      return { d, count: x.count, total: x.total, taxable, discount: x.discount, tax: x.tax };
    });
    rows = computed.map((r) => [r.d, r.count, money(r.total), money(r.taxable), money(r.discount), money(r.tax)]);
    exportRows = computed.map((r) => [r.d, r.count, num(r.total), num(r.taxable), num(r.discount), num(r.tax)]);
  } else if (active === 'volume') {
    cols = ['Date', 'Orders', 'Total sales', 'Average ticket'];
    exportCols = ['Date', 'Orders', 'Total sales INR', 'Average ticket INR'];
    const computed = days.map(([d, os]) => ({ d, ...aggregate(os) }));
    rows = computed.map((x) => [x.d, x.count, money(x.total), money(x.aov)]);
    exportRows = computed.map((x) => [x.d, x.count, num(x.total), num(x.aov)]);
  } else if (active === 'products') {
    cols = ['Product', 'Category', 'Units sold', 'Gross item sales', 'Average price'];
    exportCols = ['Product', 'Category', 'Units sold', 'Gross item sales INR', 'Average price INR'];
    rows = a.products.map((p) => [p.name, p.category, p.qty, money(p.total), money(p.total / Math.max(1, p.qty))]);
    exportRows = a.products.map((p) => [p.name, p.category, p.qty, num(p.total), num(p.total / Math.max(1, p.qty))]);
  } else if (active === 'payments') {
    cols = ['Method', 'Bills', 'Value'];
    exportCols = ['Method', 'Bills', 'Value INR'];
    rows = a.payments.map((p) => [p.method, p.count, money(p.total)]);
    exportRows = a.payments.map((p) => [p.method, p.count, num(p.total)]);
  } else if (active === 'expenses') {
    const filteredExpenses = (businessFeatures(data).expenses || []).filter((e) =>
      inDateRange(e.occurredOn, period, start, end)
    );
    cols = ['Date', 'Category', 'Description', 'Amount'];
    exportCols = ['Date', 'Category', 'Description', 'Amount INR'];
    rows = filteredExpenses.map((e) => [e.occurredOn || '', e.category || '', e.description || e.note || '', money(e.amount)]);
    exportRows = filteredExpenses.map((e) => [e.occurredOn || '', e.category || '', e.description || e.note || '', num(e.amount)]);
  } else if (active === 'inventory') {
    cols = ['Product', 'Category', 'Tracked', 'Stock', 'Status'];
    exportCols = cols;
    rows = data.products.map((p) => [
      p.name,
      p.category,
      p.tracking ? 'Yes' : 'No',
      p.tracking ? p.stock : '—',
      p.tracking ? (p.stock === 0 ? 'Out of stock' : p.stock <= 5 ? 'Low stock' : 'In stock') : 'Fast counter',
    ]);
    exportRows = rows;
  } else if (active === 'customers') {
    cols = ['Customer', 'Phone', 'Orders', 'Total spend', 'Repeat'];
    exportCols = ['Customer', 'Phone', 'Orders', 'Total spend INR', 'Repeat'];
    rows = a.customers.map((c) => [c.name, c.phone, c.count, money(c.total), c.count > 1 ? 'Yes' : 'No']);
    exportRows = a.customers.map((c) => [c.name, c.phone, c.count, num(c.total), c.count > 1 ? 'Yes' : 'No']);
  } else {
    const filteredAudit = (data.audit || []).filter((e) => inDateRange(e.date, period, start, end));
    cols = ['Time', 'Action', 'Detail'];
    exportCols = cols;
    rows = filteredAudit.map((e) => [new Date(e.date).toLocaleString('en-IN'), e.action, e.detail]);
    exportRows = filteredAudit.map((e) => [new Date(e.date).toISOString(), e.action, e.detail]);
  }

  const heading = REPORTS.find((x) => x[0] === active);
  const todayStr = day(new Date());

  return (
    <>
      <SectionHeader
        tag="BUSINESS INTELLIGENCE"
        title="Reports & analytics"
        description="Total sales, invoice audit, tax and recorded payment summaries."
        actions={
          <>
            <DateFilter {...{ period, setPeriod, start, setStart, end, setEnd }} />
            <Btn
              icon={Download}
              disabled={!exportRows.length}
              onClick={() => saveCSV(`hynox-${active}-report-${todayStr}.csv`, [exportCols, ...exportRows])}
            >
              Export report
            </Btn>
          </>
        }
      />
      <div className="metrics">
        <Metric label="Total sales" value={money(a.total)} icon={IndianRupee} detail="Billed sales incl. GST" />
        <Metric label="Payments received" value={money(a.paid)} icon={Banknote} detail="Recorded receipts" />
        <Metric label="Pending payments" value={money(a.pending)} icon={Wallet} detail="Outstanding bills" />
        <Metric label="Order volume" value={a.count} icon={ReceiptText} detail={`AOV ${money(a.aov)}`} />
        <Metric label="Tax recorded" value={money(a.tax)} icon={FileText} detail={`Discounts ${money(a.discount)}`} />
        <Metric label="Customer patrons" value={a.customers.length} icon={Users} detail="Unique recorded customers" />
      </div>
      <div className="report-modules">
        {REPORTS.map(([id, label, Icon, desc]) => (
          <button key={id} className={`report-card ${active === id ? 'active' : ''}`} onClick={() => setActive(id)}>
            <span>
              <Icon size={23} />
            </span>
            <div>
              <b>{label}</b>
              <small>{desc}</small>
            </div>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      {active === 'expenses' ? (
        <FinanceReport {...{ data, setData, notify, blocked }} />
      ) : (
        <section className="panel orders-panel">
          <div className="card-heading padded">
            <div>
              <h2>{heading[1]}</h2>
              <p>{heading[3]}</p>
            </div>
            <div className="head-actions">
              <Btn icon={Printer} variant="secondary" onClick={() => window.print()}>
                Print
              </Btn>
              <Btn
                icon={Download}
                variant="secondary"
                disabled={!orders.length}
                onClick={() => saveCSV(`hynox-gst-audit-${todayStr}.csv`, orderRows(orders))}
              >
                Audit CSV
              </Btn>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {cols.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && (
            <Empty icon={ChartNoAxesCombined} title="No activity in this period" detail="Create an order or choose another date range." />
          )}
        </section>
      )}
    </>
  );
}

export { orderRows, itemRows, Orders, Customers, REPORTS, Reports };
