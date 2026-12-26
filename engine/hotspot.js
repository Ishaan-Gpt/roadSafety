export function scoreHotspot({passages,support,quality,severity,exposure}){const recurrence=passages?support/passages:0;const evidence=quality*Math.min(support/5,1)*recurrence;return {recurrence,evidence,priority:100*evidence*(0.7*severity+0.3*exposure)}}
export function verifyRepair(baseline,followup){return baseline? (baseline-followup)/Math.max(baseline,0.01):0}
