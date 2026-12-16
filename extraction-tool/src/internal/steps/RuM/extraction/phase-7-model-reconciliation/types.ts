// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * Pipeline context required by the reconcile pass.
 *
 * Carries pipeline-context data that cannot be derived from model content
 * alone (e.g., the document model associated with an overview model, which
 * is resolved during P3 analysis).
 */
export interface ReconcileContext {
	/**
	 * Maps overview model ID → document model ID (from P3 analysis).
	 * Used to derive the `document-model-for-overview` ref on overview models.
	 */
	readonly overviewDocModelMap: ReadonlyMap<string, string>;
	/**
	 * Set of all query model IDs generated during this pipeline run (P2 + P3).
	 * Used to detect whether a `query-model-for-overview` ref should be emitted.
	 */
	readonly generatedQueryModelIds: ReadonlySet<string>;
	/**
	 * Existing overview → query reference assignments already present on models in
	 * extraction state before reconciliation.
	 *
	 * Reconciliation must preserve these valid query-backed assignments even when
	 * the query ID does not match the small suffix convention handled below
	 * (for example keepModels edit/tableList clones sharing a base `-query`).
	 */
	readonly existingOverviewQueryRefs: ReadonlyMap<string, string>;
}

/**
 * Internal editable model shape used by the reconcile phase.
 */
export interface EditableModel {
	readonly [key: string]: unknown;
	header?: unknown;
}

/**
 * Type guard for models that can be safely updated with derived `modelReferences`.
 */
export function isEditableModel(model: unknown): model is EditableModel {
	return typeof model === "object" && model !== null;
}
