export type PurchaseItem={id:string;np:string;description:string;quantity:string;unit:string;preference:'sin_definir'|'original'|'alternativo';origin?:{rowIndex:number;np:string;description:string;quantity:string}|null};
export type PurchaseData={title:string;notes:string;items:PurchaseItem[]};
export type PurchaseSource={kind:'informe'|'manual';reportId:string|null;revision:number|null;sha256:string|null;ev:string;ot:string;cliente:string};
export type PurchaseRequest={id:string;code:string;revision:number;source:PurchaseSource;data:PurchaseData;sha256:string;updatedAt:string};
export type PurchaseRow=Omit<PurchaseRequest,'data'|'sha256'>&{title:string;itemCount:number};
