// Portable data contracts only. Matching and safety rules remain on the server.
export type PieceScopeConfig={schemaVersion:1;families:{id:string;role:'structural'|'accessory';aliases:string[]}[]};
export type WorkIntentConfig={schemaVersion:1;actions:{id:string;role:'main'|'auxiliary';aliases:string[]}[];reviewTerms:string[]};
