import type {VendorRecord,VendorPageDependencies} from './vendor-types.ts';
export interface VendorDetail extends VendorRecord {model_usage_generated_at?: string | null}
export interface VendorDetailDependencies {
 Components: Pick<VendorPageDependencies['Components'],'dx' | 'ck'>;
 B4(query: string): string;_4(id: string,query: string): string;my(role?: string): string;
 ybe(date: string): string;Kw(value?: string | number | null): string;
}
