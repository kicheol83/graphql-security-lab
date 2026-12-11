export interface Actor { sub: string; role: 'USER' | 'ADMIN'; username: string; }
export interface LabContext { req: { headers: { authorization?: string }; actor?: Actor }; }
