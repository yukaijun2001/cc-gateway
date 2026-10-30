import type {LicenseModel,LicenseModelDraft} from './license-model-types.ts';
export const jP = ["low", "medium", "high", "xhigh", "max"];
export function Sne(e: LicenseModel): LicenseModelDraft {
    return {
        enabled: e.enabled === !0,
        input_mtok: String(e.input_mtok),
        output_mtok: String(e.output_mtok),
        cache_read_mtok: String(e.cache_read_mtok),
        cache_write_mtok: String(e.cache_write_mtok),
        cache_write_1h_mtok: String(e.cache_write_1h_mtok),
        effective_from: e.effective_from.slice(0, 10),
        effort_enabled: e.effort_enabled === !0,
        effort_levels: Array.isArray(e.effort_levels) ? e.effort_levels : [],
        default_effort: e.default_effort ?? null,
        inject_default_effort: e.inject_default_effort === !0
    }
}
