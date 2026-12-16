// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { OverviewModel } from "../../../../../models/overview-model.js";
import { getModelReferences } from "../model-accessors/header-accessors.js";
import { isQueryModel, isRelationshipModel } from "../model-accessors/type-guards.js";
import { ModelNotFoundError } from "../model-not-found-error.js";

interface RelationshipCharacteristic {
	readonly role: string;
	readonly documentModel?: string;
}

/**
 * Resolves only the target document model ID for a query-backed overview.
 *
 * Source-of-truth boundaries in P3:
 * - binding / RuM / OverviewContext provide `relationshipName` and `targetRole`
 * - relationship model `entityCharacteristics` provide role-to-document mapping
 *   and the source role
 * - query content is only consulted here for the primary overview target
 *   document model via `content.targetDocumentModel`
 */
export function getQueryBackedOverviewTargetDocumentModelId(
	overview: OverviewModel,
	resolveModel: (modelId: string) => object | undefined
): string | undefined {
	const queryRef = getModelReferences(overview).find(
		(ref) => ref.purpose === "query-model-for-overview" && typeof ref.reference === "string" && ref.reference.length > 0
	)?.reference;

	if (queryRef === undefined) {
		return undefined;
	}

	const queryModel = resolveModel(queryRef);

	if (!queryModel || !isQueryModel(queryModel)) {
		return undefined;
	}

	const targetDocumentModel = queryModel.content.targetDocumentModel;

	return typeof targetDocumentModel === "string" && targetDocumentModel.length > 0 ? targetDocumentModel : undefined;
}

/**
 * Attempts to resolve the overview's target document model without a generated
 * document wrapper.
 *
 * Prefers an existing `query-model-for-overview` target when present. Otherwise,
 * falls back to the direct `document-model-for-overview` reference used by plain
 * overview models such as Address-overview. This keeps relationship-specific
 * query refs on emitted clones resolvable even when no generated document model
 * participates in the traversal.
 */
export function getFallbackTargetDocumentModelId(
	overview: OverviewModel,
	resolveModel: (modelId: string) => object | undefined
): string | undefined {
	const queryTargetDocumentModelId = getQueryBackedOverviewTargetDocumentModelId(overview, resolveModel);

	if (queryTargetDocumentModelId !== undefined) {
		return queryTargetDocumentModelId;
	}

	return getModelReferences(overview).find(
		(ref) =>
			ref.purpose === "document-model-for-overview" && typeof ref.reference === "string" && ref.reference.length > 0
	)?.reference;
}

/**
 * Resolves the source role and its optional document model ID from a relationship
 * model's `entityCharacteristics` array.
 *
 * Source-of-truth boundaries in P3:
 * - binding / RuM / OverviewContext provide `relationshipName` and `targetRole`
 * - relationship model `entityCharacteristics` provide role-to-document mapping
 *   and the source role
 * - query content is not a relationship-detail source
 *
 * This assumes binary relationship semantics. If exactly one characteristic role
 * differs from `targetRole`, that role is treated as the source/form role. If
 * multiple roles differ, the relationship is ambiguous for this phase and no
 * source context is resolved.
 */
export function resolveSourceContextFromRelationship(
	resolveModel: (modelId: string) => object | undefined,
	relationshipName: string,
	targetRole: string
): { readonly sourceRole: string; readonly sourceDocumentModelId?: string } | undefined {
	const characteristics = getRelationshipCharacteristics(resolveModel, relationshipName);

	const nonTargetCharacteristics = characteristics.filter((characteristic) => characteristic.role !== targetRole);

	if (nonTargetCharacteristics.length !== 1) {
		return undefined;
	}

	const sourceCharacteristic = nonTargetCharacteristics[0];

	return {
		sourceRole: sourceCharacteristic.role,
		sourceDocumentModelId: sourceCharacteristic.documentModel
	};
}

/**
 * Resolves the document model ID for a specific role from a relationship model's
 * `entityCharacteristics` array.
 *
 * Used as a fallback when generated-doc analysis cannot determine the target
 * document model — for example when the generated doc uses the inline-field
 * pattern (no `includeConfig` reference) and the document model ID must be
 * sourced from the relationship's role characteristic instead.
 */
export function resolveTargetDocumentModelIdFromRelationship(
	resolveModel: (modelId: string) => object | undefined,
	relationshipName: string,
	targetRole: string
): string | undefined {
	const characteristics = getRelationshipCharacteristics(resolveModel, relationshipName);

	const targetCharacteristic = characteristics.find((characteristic) => characteristic.role === targetRole);

	return typeof targetCharacteristic?.documentModel === "string" && targetCharacteristic.documentModel.length > 0
		? targetCharacteristic.documentModel
		: undefined;
}

function getRelationshipCharacteristics(
	resolveModel: (modelId: string) => object | undefined,
	relationshipName: string
): readonly RelationshipCharacteristic[] {
	const relationshipModel = resolveModel(relationshipName);

	if (relationshipModel === undefined) {
		throw new ModelNotFoundError(relationshipName);
	}

	if (!isRelationshipModel(relationshipModel)) {
		throw new ModelNotFoundError(relationshipName);
	}

	return relationshipModel.content.entityCharacteristics;
}
