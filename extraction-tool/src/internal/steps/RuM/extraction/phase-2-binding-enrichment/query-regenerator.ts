// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { QueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import type { RelationshipUiModel } from "../../relationship-ui-model.js";
import { QUERY_MODEL_VERSION } from "../constants.js";
import { isQueryModel, isRelationshipModel } from "../model-accessors/type-guards.js";

import type { BindingResult, EnrichmentContext, QueryRegeneratorResult } from "./types.js";

function getBindingModel(binding: BindingResult): RelationshipUiModel {
	return binding.relationshipUiModel ?? binding.ruModel;
}

function getBindingRelationshipName(binding: BindingResult): string {
	return binding.relationshipName ?? binding.ruModel.content.relationshipName;
}

function getBindingTargetRole(binding: BindingResult): string {
	return binding.targetRole ?? binding.ruModel.content.targetRole;
}

/**
 * Query model reference key patterns in component configuration.
 * These are the keys that contain query model IDs.
 */
const QUERY_REF_KEYS = ["availableItemsQueryModel", "selectedItemQueryModel"] as const;

/** Extracts query model IDs referenced in a binding's component configuration. */
function extractReferencedQueryIds(binding: BindingResult): readonly string[] {
	const component = getBindingModel(binding).content.component;
	const ids: string[] = [];

	for (const key of QUERY_REF_KEYS) {
		const value = component[key];

		if (typeof value === "string" && value.length > 0) {
			ids.push(value);
		}
	}

	return ids;
}

/** Checks whether a query model with the given ID exists and is valid. */
function queryModelExists(context: EnrichmentContext, queryId: string): boolean {
	const model = context.resolveModel(queryId);

	return model !== undefined && isQueryModel(model);
}

/** Resolves the target document model ID for a dropdown query binding. */
function resolveDropdownTargetDocumentModel(
	context: EnrichmentContext,
	binding: BindingResult | undefined
): string | undefined {
	if (binding === undefined) {
		return undefined;
	}

	const relationshipModel = context.resolveModel(getBindingRelationshipName(binding));

	if (!relationshipModel || !isRelationshipModel(relationshipModel)) {
		return undefined;
	}

	for (const characteristic of relationshipModel.content.entityCharacteristics) {
		if (characteristic.role === getBindingTargetRole(binding) && characteristic.documentModel.length > 0) {
			return characteristic.documentModel;
		}
	}

	return undefined;
}

/** Creates a query model with sensible defaults when regeneration data is incomplete. */
function createRegeneratedQueryModel(
	queryId: string,
	context: EnrichmentContext,
	binding: BindingResult | undefined
): QueryModel {
	const targetDocumentModel = resolveDropdownTargetDocumentModel(context, binding);
	const relationshipName = binding === undefined ? undefined : getBindingRelationshipName(binding);
	const hasDropdownReferences =
		typeof targetDocumentModel === "string" &&
		targetDocumentModel.length > 0 &&
		typeof relationshipName === "string" &&
		relationshipName.length > 0;

	return {
		header: {
			id: queryId,
			modelType: "query",
			modelVersion: QUERY_MODEL_VERSION,
			annotations: [...(context.rolesAnnotations ?? [])],
			modelReferences: hasDropdownReferences
				? [
						{
							purpose: "document-model-for-query",
							modelType: "document",
							alias: "DM",
							reference: targetDocumentModel
						},
						{
							purpose: "relationship-model-for-query",
							modelType: "relationship",
							alias: "RM",
							reference: relationshipName
						}
					]
				: []
		},
		content: {
			targetDocumentModel: targetDocumentModel ?? "",
			projectionName: "document",
			paging: {
				pageNumber: 0,
				pageSize: 50
			},
			links: []
		}
	};
}

/** Regenerates missing query models for bindings that reference query IDs absent on disk. */
export function regenerateMissingQueryModels(
	bindings: readonly BindingResult[],
	context: EnrichmentContext
): QueryRegeneratorResult {
	// Collect unique query model IDs from all bindings
	const referencedIds = new Set<string>();
	const referencedBindingByQueryId = new Map<string, BindingResult>();

	for (const binding of bindings) {
		const ids = extractReferencedQueryIds(binding);

		for (const id of ids) {
			referencedIds.add(id);

			if (!referencedBindingByQueryId.has(id)) {
				referencedBindingByQueryId.set(id, binding);
			}
		}
	}

	// Check each referenced query model and regenerate if missing
	const regenerated: QueryModel[] = [];

	for (const queryId of referencedIds) {
		if (!queryModelExists(context, queryId)) {
			regenerated.push(createRegeneratedQueryModel(queryId, context, referencedBindingByQueryId.get(queryId)));
		}
	}

	return {
		updatedBindings: bindings,
		regeneratedQueryModels: regenerated
	};
}
