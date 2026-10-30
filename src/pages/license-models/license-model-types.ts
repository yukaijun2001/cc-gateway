import type {ModelPricing,ModelPricingCapabilities} from '../model-pricing/model-pricing-types.ts';
export interface LicenseModel extends ModelPricing {enabled: boolean;effective_from: string;source_revision?: string | number | null}
export interface LicenseModelDraft extends ModelPricingCapabilities {
 enabled: boolean;input_mtok: string;output_mtok: string;cache_read_mtok: string;
 cache_write_mtok: string;cache_write_1h_mtok: string;effective_from: string;
}
export interface LicenseModelsDialogProps {open: boolean;onClose(): void;revision?: string | number | null}
