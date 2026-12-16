// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { LocalizedModelText } from "@com.mgmtp.a12.utils/utils-localization";

import type { RelationshipUiModel } from "../../relationship-ui-model.js";
import { hasNonEmptyLabels, isValidLocalizedModelText } from "../model-accessors/localization-helpers.js";
import { isRelationshipModel } from "../model-accessors/type-guards.js";

import type { BindingResult, EnrichmentContext } from "./types.js";

export { hasNonEmptyLabels };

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
 * Enriches binding labels by loading relationship models and extracting
 * labels from matching entity characteristics.
 *
 * For each BindingResult with missing/empty header.labels:
 * 1. Loads the relationship model via context.resolveModel()
 * 2. Guards with isRelationshipModel()
 * 3. Extracts labels from entity characteristics matching the target role
 * 4. Merges by locale (GAP-13)
 * 5. Only enriches when relationship provides non-empty labels (GAP-12)
 */
export function enrichBindingLabels(
	bindings: readonly BindingResult[],
	context: EnrichmentContext
): readonly BindingResult[] {
	return bindings.map((binding) => enrichSingleBindingLabel(binding, context));
}

/**
 * Merges existing labels with supplement labels by locale.
 * Relationship labels supplement, never replace existing binding labels (GAP-13).
 */
function mergeLabelsByLocale(
	existing: LocalizedModelText | undefined,
	supplement: LocalizedModelText
): LocalizedModelText {
	if (!existing) {
		return supplement;
	}

	const existingLocales = new Set(existing.map((entry) => entry.locale));
	const newEntries = supplement.filter((entry) => !existingLocales.has(entry.locale));

	return [...existing, ...newEntries];
}

/** Finds the labels for the entity characteristic matching the target role. */
function findEntityCharacteristicLabels(
	relationshipModel: RelationshipModel,
	targetRole: string
): LocalizedModelText | undefined {
	const { content } = relationshipModel;

	if (typeof content !== "object" || content === null) {
		throw new Error("Model is missing content");
	}

	const entityCharacteristics = content.entityCharacteristics;

	if (!Array.isArray(entityCharacteristics)) {
		return undefined;
	}

	const relationshipCharacteristic = entityCharacteristics.find((characteristic) => characteristic.role === targetRole);

	if (!relationshipCharacteristic || !isValidLocalizedModelText(relationshipCharacteristic.labels)) {
		return undefined;
	}

	return relationshipCharacteristic.labels;
}

/**
 * Enriches a single binding by extracting labels from the relationship model.
 * Only enriches when the binding lacks non-empty header labels and the relationship
 * provides non-empty labels (GAP-12). Merges by locale (GAP-13).
 */
function enrichSingleBindingLabel(binding: BindingResult, context: EnrichmentContext): BindingResult {
	const relationshipUiModel = getBindingModel(binding);

	if (relationshipUiModel.content.component.componentType !== "DropDownSelection") {
		return binding;
	}

	const currentLabel = relationshipUiModel.header.labels;

	// Load relationship model
	const relationshipModel = context.resolveModel(getBindingRelationshipName(binding));

	if (!relationshipModel || !isRelationshipModel(relationshipModel)) {
		return binding;
	}

	// GAP-8: entityCharacteristics is an Array, accessed by role
	const relationshipLabels = findEntityCharacteristicLabels(relationshipModel, getBindingTargetRole(binding));

	// GAP-12: Only enrich if relationship provides non-empty labels
	if (!relationshipLabels || !hasNonEmptyLabels(relationshipLabels)) {
		return binding;
	}

	// GAP-13: Merge by locale — relationship labels supplement, never replace
	const mergedLabels = mergeLabelsByLocale(currentLabel, relationshipLabels);

	return {
		...binding,
		relationshipUiModel: {
			...relationshipUiModel,
			header: {
				...relationshipUiModel.header,
				labels: mergedLabels
			}
		}
	};
}
