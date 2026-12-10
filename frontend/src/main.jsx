import React,{useEffect,useMemo,useRef,useState} from 'react';
import{createRoot}from'react-dom/client';

import{Boxes,LayoutDashboard,Package,ClipboardList,Upload,Plus,Search,ArrowDownToLine,TriangleAlert,TrendingUp,Warehouse,ChevronDown,X,Check,RefreshCw,Eye,LockKeyhole,ShieldCheck}from'lucide-react';
import'./style.css';
import './login.css';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : '');
const tabSessionKey = 'inventory.signed-in';
const dashboardDate = new Intl.DateTimeFormat('en-US', {
 timeZone: 'America/New_York',
 weekday: 'long',
 month: 'long',
 day: 'numeric',
 year: 'numeric',
});

function DashboardDate() {
 const [date, setDate] = useState(() => dashboardDate.format(new Date()));

 useEffect(() => {
  let timer;
  const update = () => {
   window.clearTimeout(timer);
   const now = Date.now();
   setDate(dashboardDate.format(now));
   timer = window.setTimeout(update, 60_000 - now % 60_000);
  };
  update();
  document.addEventListener('visibilitychange', update);
  window.addEventListener('focus', update);
  return () => {
   window.clearTimeout(timer);
   document.removeEventListener('visibilitychange', update);
   window.removeEventListener('focus', update);
  };
 }, []);

 return date.toUpperCase();
}

async function apiRequest(path, options = {}) {
 const headers = new Headers(options.headers);
 if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
 if (options.method && options.method !== 'GET') headers.set('X-Inventory-Request', '1');
 const response = await fetch(API + path, { ...options, headers, credentials: 'include' });
 if (!response.ok) {
  const body = await response.json().catch(() => ({}));
  const error = new Error(typeof body.detail === 'string' ? body.detail : `Request failed (${response.status})`);
  error.status = response.status;
  throw error;
 }
 return response.status === 204 ? null : response.json();
}

function App() {
 const [session, setSession] = useState(null);
 const [checking, setChecking] = useState(true);
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState('');

 useEffect(() => {
  const hideCachedPage = () => {
   if (window.location.pathname === '/inventory') document.documentElement.style.visibility = 'hidden';
  };
  const reloadCachedPage = (event) => {
   if (event.persisted) window.location.reload();
  };
  window.addEventListener('pagehide', hideCachedPage);
  window.addEventListener('pageshow', reloadCachedPage);
  apiRequest('/api/auth/session')
   .then(async currentSession => {
    if (sessionStorage.getItem(tabSessionKey)) {
     setSession(currentSession);
     return;
    }
    // A fresh tab must sign in again even if the browser still has the cookie.
    await apiRequest('/api/auth/logout', { method: 'POST' });
    if (window.location.pathname !== '/login') window.location.replace('/login');
   })
   .catch(error => {
    if (error.status === 401 && window.location.pathname === '/inventory') {
     window.location.replace('/login');
    } else if (error.status !== 401) {
     setError(error.message);
    }
   })
   .finally(() => setChecking(false));
  return () => {
   window.removeEventListener('pagehide', hideCachedPage);
   window.removeEventListener('pageshow', reloadCachedPage);
  };
 }, []);

 async function signIn(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const body = JSON.stringify(Object.fromEntries(new FormData(form)));
  setBusy(true);
  setError('');
  try {
   await apiRequest('/api/auth/login', { method: 'POST', body });
   sessionStorage.setItem(tabSessionKey, '1');
   window.location.replace('/inventory');
  } catch (error) {
   setError(error.message);
  } finally {
   setBusy(false);
  }
 }

 async function signOut() {
  setBusy(true);
  setError('');
  try {
   await apiRequest('/api/auth/logout', { method: 'POST' });
   sessionStorage.removeItem(tabSessionKey);
   window.location.replace('/login');
  } catch (error) {
   setError(error.message);
  } finally {
   setBusy(false);
  }
 }

 if (session) {
  return <Inventory username={session.username} signingOut={busy} signOut={signOut}
    signOutError={error} onExpired={() => window.location.replace('/login')} />;
 }

 return <LoginPage checking={checking} busy={busy} error={error} onSignIn={signIn} />;
}

const benefits = [
 [Eye, 'Real-time inventory visibility'],
 [TrendingUp, 'Intelligent reorder recommendations'],
 [Boxes, 'Improved operational efficiency'],
 [ClipboardList, 'Inventory discrepancy detection'],
];

function LoginPage({ checking, busy, error, onSignIn }) {
 const formRef = useRef(null);

 useEffect(() => {
  const clearCredentials = () => formRef.current?.reset();
  clearCredentials();
  window.addEventListener('pageshow', clearCredentials);
  return () => window.removeEventListener('pageshow', clearCredentials);
 }, []);

 return <div className="login-page">
  <main className="login-layout">
   <section className="login-intro" aria-labelledby="login-headline">
    <div className="login-brand">
     <span className="login-monogram">H&amp;M</span>
     <div>
      <strong>Inventory Management System</strong>
      <small>Huskisson &amp; Morris <span aria-hidden="true">|</span> An IT Advisory and Application Delivery Firm</small>
     </div>
    </div>
    <div className="login-project">
     <h1 id="login-headline">Smarter Inventory.<br />Better Decisions.</h1>
     <section>
      <h2>Project Overview</h2>
      <p>Transform inventory management with a centralized, intuitive solution that improves inventory visibility, streamlines operations, and supports informed purchasing decisions.</p>
     </section>
     <section>
      <h2>Project Objective</h2>
      <p>Reduce stockouts, minimize excess inventory, improve inventory accuracy, and simplify replenishment through actionable insights and automated reorder recommendations.</p>
     </section>
     <ul className="login-benefits" aria-label="Business benefits">
      {benefits.map(([Icon, label]) => <li key={label}><Icon size={21} aria-hidden="true" />{label}</li>)}
     </ul>
    </div>
   </section>
   <section className="login-access" aria-labelledby="login-title">
    <div className="login-card">
     <div className="login-lock"><LockKeyhole size={28} aria-hidden="true" /></div>
     <h2 id="login-title">Welcome Back</h2>
     <p className="login-subtitle">Sign in to manage your inventory</p>
     <form ref={formRef} onSubmit={onSignIn} autoComplete="off">
      <label>Username
       <input name="username" placeholder="Enter your username" autoComplete="off" autoCapitalize="none" maxLength={64} required />
      </label>
      <label>Password
       <input name="password" placeholder="Enter your password" type="password" autoComplete="off" maxLength={1024} required />
      </label>
      {error && <p role="alert" className="login-error">{error}</p>}
      <button type="submit" disabled={busy || checking}>
       {checking ? 'Checking session…' : busy ? 'Signing in…' : 'Sign In'}
      </button>
     </form>
     <p className="login-security"><ShieldCheck size={16} aria-hidden="true" />Secure access for authorized users</p>
    </div>
   </section>
  </main>
 </div>;
}

function Inventory({ username, signingOut, signOut, signOutError, onExpired }){
 const [products,setProducts]=useState([]),[alerts,setAlerts]=useState([]),[counts,setCounts]=useState([]),[tab,setTab]=useState('Overview'),[query,setQuery]=useState(''),[modal,setModal]=useState(''),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const request = async (path, options) => {
  try {
   return await apiRequest(path, options);
  } catch (error) {
   if (error.status === 401) onExpired();
   throw error;
  }
 };
 const refresh=async()=>{try{const[p,a,c]=await Promise.all([request('/api/products'),request('/api/alerts'),request('/api/counts')]);setProducts(p);setAlerts(a);setCounts(c);setError('')}catch(e){setError(e.message)}};
 useEffect(()=>{refresh()},[]);
 const reorder=useMemo(()=>products.filter(p=>p.quantity<=p.reorder_point),[products]);
 const total=products.reduce((n,p)=>n+p.quantity,0), healthy=products.length-reorder.length;
 const visible=products.filter(p=>(p.name+' '+p.sku+' '+p.supplier).toLowerCase().includes(query.toLowerCase()));
 const act=async fn=>{setBusy(true);setError('');try{await fn();await refresh()}catch(e){setError(e.message)}finally{setBusy(false)}};
 const save=async data=>act(async()=>{if(editing)await request(`/api/products/${editing.id}`,{method:'PUT',body:JSON.stringify(data)});else await request('/api/products',{method:'POST',body:JSON.stringify(data)});setNotice(editing?'Product updated':'Product added');setModal('');setEditing(null)});
 const nav=[['Overview',LayoutDashboard],['Products',Package],['Reorder queue',ClipboardList],['Physical counts',Boxes]];
 return <div className="app"><aside className="sidebar"><div className="brand"><div className="brand-mark">H&amp;M</div><div className="brand-copy"><strong>HUSKISSON &amp; MORRIS</strong><small>An IT Advisory and Application Delivery Firm</small></div></div><div className="workspace"><div className="workspace-icon">P</div><div><b>Pilot workspace</b><small>Inventory manager</small></div><ChevronDown size={15}/></div><label className="nav-label">WORKSPACE</label><nav>{nav.map(([label,Icon])=><button key={label} className={tab===label?'active':''} onClick={()=>setTab(label)}><Icon size={17}/><span>{label}</span>{label==='Reorder queue'&&reorder.length>0&&<i>{reorder.length}</i>}</button>)}</nav><div className="side-bottom"><div className="help-card"><div className="help-spark">✳</div><b>Keep stock in check</b><p>Import a CSV or add your products to get started.</p><button onClick={()=>setModal('import')}>Import inventory <ArrowDownToLine size={14}/></button></div><div className="profile"><div className="avatar">{username.slice(0, 2).toUpperCase()}</div><div className="profile-info"><b>{username}</b><button className="text-button sign-out" onClick={signOut} disabled={signingOut}>Sign out</button></div></div></div></aside>
 <main className="main"><header className="app-header"><div className="product-identity"><div className="product-title">Small Business Inventory Management System</div><div className="product-subtitle"><span className="pilot-badge">PILOT</span><span className="crumb">Workspace <span>/</span> <b>{tab}</b></span></div><p className="charter-question">The question from our charter:  What are the current inventory levels of all products and identify those in need of reordering</p></div><div className="header-right"><span className="sync"><i/> All changes saved</span><button className="icon-button" onClick={refresh} title="Refresh"><RefreshCw size={18}/></button><button className="button primary small" onClick={()=>{setEditing(null);setModal('product')}}><Plus size={17}/> Add product</button></div></header>
 <div className="content">{signOutError && <div className="error" role="alert">{signOutError}</div>}{error&&<div className="error"><TriangleAlert size={17}/>{error}<button onClick={()=>setError('')}><X size={14}/></button></div>}{notice&&<div className="notice"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
 {tab==='Overview'&&<><div className="page-intro"><div><div className="eyebrow"><DashboardDate /> <span>•</span> INVENTORY OVERVIEW</div><h1>Inventory overview <span className="wave">✳</span></h1><p>Here's what's happening with your inventory today.</p></div><button className="button secondary" onClick={()=>setModal('import')}><Upload size={16}/> Import CSV</button></div><Stats products={products} total={total} reorder={reorder} healthy={healthy}/><div className="section-head"><div><h2>Needs your attention</h2><p>Products at or below their reorder point</p></div><button className="text-button" onClick={()=>setTab('Reorder queue')}>View reorder queue <span>→</span></button></div><ProductTable rows={reorder.slice(0,5)} compact onEdit={p=>{setEditing(p);setModal('product')}} onQuantity={(p,q)=>act(()=>request(`/api/products/${p.id}/quantity`,{method:'PATCH',body:JSON.stringify({quantity:q})}))}/><div className="section-head recent-head"><div><h2>All products</h2><p>Your complete product catalog</p></div><button className="text-button" onClick={()=>setTab('Products')}>View all products <span>→</span></button></div><ProductTable rows={products.slice(0,5)} compact onEdit={p=>{setEditing(p);setModal('product')}} onQuantity={(p,q)=>act(()=>request(`/api/products/${p.id}/quantity`,{method:'PATCH',body:JSON.stringify({quantity:q})}))}/></>}
 {tab==='Products'&&<><div className="page-intro"><div><div className="eyebrow">CATALOG</div><h1>Products</h1><p>Manage your inventory, suppliers, and reorder settings.</p></div><button className="button secondary" onClick={()=>setModal('import')}><Upload size={16}/> Import CSV</button></div><div className="toolbar"><div className="search"><Search size={16}/><input placeholder="Search products, SKU or supplier..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span className="result-count">{visible.length} products</span></div><ProductTable rows={visible} onEdit={p=>{setEditing(p);setModal('product')}} onQuantity={(p,q)=>act(()=>request(`/api/products/${p.id}/quantity`,{method:'PATCH',body:JSON.stringify({quantity:q})}))} onDelete={p=>act(()=>request(`/api/products/${p.id}`,{method:'DELETE'}))}/></>}
 {tab==='Reorder queue'&&<><div className="page-intro"><div><div className="eyebrow">REPLENISHMENT</div><h1>Reorder queue</h1><p>Recommendations are based on each product's reorder point.</p></div></div><div className="queue-banner"><div className="queue-icon"><TriangleAlert size={19}/></div><div><b>{reorder.length} {reorder.length===1?'product needs':'products need'} attention</b><p>Current stock is at or below the configured reorder point.</p></div><div className="queue-number">{reorder.length.toString().padStart(2,'0')}</div></div><ProductTable rows={reorder} onEdit={p=>{setEditing(p);setModal('product')}} onQuantity={(p,q)=>act(()=>request(`/api/products/${p.id}/quantity`,{method:'PATCH',body:JSON.stringify({quantity:q})}))}/></>}
 {tab==='Physical counts'&&<><div className="page-intro"><div><div className="eyebrow">RECONCILIATION</div><h1>Physical counts</h1><p>Record shelf counts and review differences from system stock.</p></div><button className="button primary" onClick={()=>setModal('count')}><Plus size={16}/> Record a count</button></div><div className="count-summary"><div><span>COUNT ENTRIES</span><b>{counts.length}</b></div><div><span>DISCREPANCIES</span><b>{counts.filter(c=>c.discrepancy!==0).length}</b></div><div><span>COUNT EVENTS</span><b>{new Set(counts.map(c=>c.event_id)).size}</b></div></div><div className="table-wrap"><table><thead><tr><th>PRODUCT</th><th>EVENT</th><th>RECORDED</th><th>COUNTED</th><th>VARIANCE</th><th>DATE</th></tr></thead><tbody>{counts.map(c=><tr key={c.id}><td><b>{c.product_name}</b><small>{c.sku}</small></td><td>{c.event_id}</td><td>{c.recorded_quantity}</td><td>{c.counted_quantity}</td><td><span className={`variance ${c.discrepancy?'different':''}`}>{c.discrepancy>0?'+':''}{c.discrepancy}</span></td><td>{new Date(c.counted_at).toLocaleDateString()}</td></tr>)}</tbody></table>{!counts.length&&<Empty title="No counts recorded" text="Start a count event to reconcile shelf stock with your records."/>}</div></>}
 </div></main>{modal&&<Modal type={modal} product={editing} products={products} close={()=>{setModal('');setEditing(null)}} save={save} busy={busy} act={act} request={request} notice={setNotice}/> }</div>
}
function Stats({products,total,reorder,healthy}){return <div className="stats"><div className="stat-card"><div className="stat-top"><span>Total products</span><div className="stat-icon blue"><Package size={17}/></div></div><div className="stat-value">{products.length}<small> active SKUs</small></div><div className="stat-foot">Across your catalog</div></div><div className="stat-card"><div className="stat-top"><span>Units in stock</span><div className="stat-icon violet"><Boxes size={17}/></div></div><div className="stat-value">{total.toLocaleString()}<small> units</small></div><div className="stat-foot">Combined quantity on hand</div></div><div className="stat-card"><div className="stat-top"><span>Need reordering</span><div className="stat-icon orange"><TriangleAlert size={17}/></div></div><div className="stat-value">{reorder.length}<small> products</small></div><div className="stat-foot"><span className="alert-foot"><i/> Requires attention</span></div></div><div className="stat-card"><div className="stat-top"><span>Healthy stock</span><div className="stat-icon green"><TrendingUp size={17}/></div></div><div className="stat-value">{healthy}<small> products</small></div><div className="stat-foot">Above reorder point</div></div></div>}
function ProductTable({rows,compact=false,onEdit,onQuantity,onDelete}){return <div className="table-wrap"><table><thead><tr><th>PRODUCT</th><th>SKU</th><th>SUPPLIER</th><th>IN STOCK</th><th>REORDER AT</th><th>STATUS</th><th></th></tr></thead><tbody>{rows.map((p,i)=><tr key={p.id}><td><div className="product-cell"><div className={`product-avatar color-${i%6}`}>{p.name.slice(0,1).toUpperCase()}</div><div><b>{p.name}</b><small>Order qty {p.reorder_quantity}</small></div></div></td><td className="sku">{p.sku}</td><td>{p.supplier}</td><td><div className="quantity-cell"><b>{p.quantity}</b><button title="Adjust quantity" onClick={()=>{const v=prompt(`Set quantity for ${p.name}`,p.quantity);if(v!==null&&/^\d+$/.test(v))onQuantity?.(p,Number(v))}}>Adjust</button></div></td><td>{p.reorder_point} <span className="unit">units</span></td><td><span className={`pill ${p.status==='In stock'?'good':'low'}`}><i/>{p.status}</span></td><td><div className="row-actions"><button title="Edit product" onClick={()=>onEdit?.(p)}>Edit</button>{!compact&&<button title="Delete product" onClick={()=>confirm(`Delete ${p.name}?`)&&onDelete?.(p)}>Delete</button>}</div></td></tr>)}</tbody></table>{!rows.length&&<Empty title="Nothing to show" text="Products matching this view will appear here."/>}</div>}
function Empty({title,text}){return <div className="empty"><div><Package size={20}/></div><b>{title}</b><p>{text}</p></div>}
function Modal({type,product,products,close,save,busy,act,request,notice}){const[form,setForm]=useState(product||{sku:'',name:'',supplier:'',quantity:0,reorder_point:0,reorder_quantity:1});const update=e=>setForm({...form,[e.target.name]:e.target.type==='number'?Number(e.target.value):e.target.value});const submit=e=>{e.preventDefault();save(form)};
 const title=type==='product'?(product?'Edit product':'Add a product'):type==='import'?'Import inventory':type==='count'?'Record physical count':'Inventory';
 return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="modal-head"><div><span className="eyebrow">{type==='product'?'PRODUCT DETAILS':type==='count'?'INVENTORY COUNT':'STOCKROOM'}</span><h2>{title}</h2></div><button className="icon-button" onClick={close}><X size={18}/></button></div>
 {type==='product'&&<form onSubmit={submit}><div className="form-grid"><label>Product name<input required name="name" maxLength="160" value={form.name} onChange={update}/></label><label>SKU<input required name="sku" maxLength="64" value={form.sku} onChange={update}/></label><label>Supplier<input required name="supplier" maxLength="160" value={form.supplier} onChange={update}/></label><label>Current quantity<input required type="number" min="0" name="quantity" value={form.quantity} onChange={update}/></label><label>Reorder point<input required type="number" min="0" name="reorder_point" value={form.reorder_point} onChange={update}/></label><label>Reorder quantity<input required type="number" min="1" name="reorder_quantity" value={form.reorder_quantity} onChange={update}/></label></div><div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button disabled={busy} className="button primary" type="submit">{product?'Save changes':'Add product'}</button></div></form>}
 {type==='import'&&<form onSubmit={async e=>{e.preventDefault();const file=e.currentTarget.file.files[0];if(!file)return;await act(async()=>{const fd=new FormData();fd.append('file',file);const res=await request('/api/import',{method:'POST',body:fd});notice(`${res.length} products imported`);close()})}}><p className="modal-copy">Upload a CSV to add or update products by SKU. Required columns: sku, name, supplier, quantity, reorder_point, reorder_quantity.</p><label className="file-drop"><Upload size={22}/><b>Choose a CSV file</b><span>or drag it here</span><input name="file" type="file" accept=".csv,text/csv" required/></label><a className="download-link" href="/sample_inventory.csv" download><ArrowDownToLine size={14}/> Download sample CSV</a><div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button disabled={busy} className="button primary">Import products</button></div></form>}
 {type==='count'&&<form onSubmit={async e=>{e.preventDefault();await act(async()=>{const res=await request('/api/counts',{method:'POST',body:JSON.stringify(form)});notice(res.discrepancy===0?'Count recorded, no variance':`Count recorded, variance ${res.discrepancy>0?'+':''}${res.discrepancy}`);close()})}}><div className="form-grid"><label className="span-two">Product<select required value={form.product_id||''} onChange={e=>setForm({...form,product_id:Number(e.target.value)})}><option value="">Select a product</option>{products.map(p=><option value={p.id} key={p.id}>{p.name} ({p.sku})</option>)}</select></label><label>Count event<input required placeholder="e.g. October cycle count" value={form.event_id||''} onChange={e=>setForm({...form,event_id:e.target.value})}/></label><label>Counted quantity<input required type="number" min="0" value={form.counted_quantity??''} onChange={e=>setForm({...form,counted_quantity:Number(e.target.value)})}/></label><label className="span-two">Note (optional)<input value={form.note||''} onChange={e=>setForm({...form,note:e.target.value})}/></label></div><div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button disabled={busy} className="button primary">Save count</button></div></form>}
 </div></div>}

createRoot(document.getElementById('root')).render(<App/>);
