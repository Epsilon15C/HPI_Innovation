import {useState} from 'react';
import {PurchaseRequestsView} from './PurchaseRequestsView';
import {SuppliersView} from './SuppliersView';
import {ItemOffersView} from './ItemOffersView';
import './supplier-offers.css';
export function QuotationsWorkspace(){const [tab,setTab]=useState<'requests'|'suppliers'|'offers'>('requests');return <><div className="quotations-tabs" role="tablist" aria-label="Cotizaciones">{([['requests','Requerimientos'],['suppliers','Proveedores'],['offers','Ofertas por ítem']] as const).map(([id,label])=><button key={id} role="tab" aria-selected={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</div>{tab==='requests'?<PurchaseRequestsView/>:tab==='suppliers'?<SuppliersView/>:<ItemOffersView onNewRequest={()=>setTab('requests')}/>}</>;}
