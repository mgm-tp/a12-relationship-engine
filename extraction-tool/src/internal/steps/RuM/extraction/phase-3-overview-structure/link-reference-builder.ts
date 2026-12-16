// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { LegacyGeneratedDocumentModel } from "../../../../../models/legacy-generated-document-model.js";
import { OverviewModel } from "../../../../../models/overview-model.js";
import { ATTACHMENT_USAGE_TYPE, MULTI_SELECT_USAGE_TYPE } from "../constants.js";

import { elementExistsInReferencedModel } from "./generated-doc-overview-helpers.js";
import type { ColumnClassification } from "./types.js";

/** Adds CHILD/LINK linkReferences to overview columns based on relationship semantics. */
export function addLinkReferences(
	columns: readonly OverviewModel.ReferenceColumn[],
	elementClassifications: readonly ColumnClassification[],
	linkDocModel: LegacyGeneratedDocumentModel | undefined,
	duplicatesAllowed: boolean,
	relationship: string,
	targetRole: string,
	linkTargetRole: string,
	resolveModel?: (id: string) => unknown
): ReadonlyArray<OverviewModel.ReferenceColumn | OverviewModel.LinkColumn.Reference> {
	if (columns.length !== elementClassifications.length) {
		return columns;
	}

	if (relationship.trim().length === 0 || targetRole.trim().length === 0 || linkTargetRole.trim().length === 0) {
		return columns;
	}

	return columns.map((column, index) => {
		const classification = elementClassifications[index];
		const newRefs: OverviewModel.LinkReference[] = [];

		if (classification.kind === "target") {
			if (duplicatesAllowed) {
				newRefs.push({ relationship, targetRole, type: "CHILD" });
			}
		} else if (classification.kind === "relationship") {
			const rootGroups = linkDocModel?.content.modelRoot.rootGroups ?? [];
			const fieldInReferencedDm =
				resolveModel !== undefined
					? rootGroups.some((rootGroup) =>
							(rootGroup.Group?.elements ?? []).some((wrapper) => {
								const ref = wrapper.Group?.includeConfig?.reference;

								if (ref === undefined) {
									return false;
								}

								const rawDm = resolveModel(ref);

								if (rawDm === undefined) {
									return false;
								}

								return elementExistsInReferencedModel(
									rawDm,
									classification.originalElementId,
									[ATTACHMENT_USAGE_TYPE, MULTI_SELECT_USAGE_TYPE],
									resolveModel
								);
							})
						)
					: false;

			if (fieldInReferencedDm) {
				newRefs.push({
					relationship,
					targetRole: linkTargetRole,
					type: "LINK"
				});
			}
		}

		// Merge with existing linkReferences if any
		if (newRefs.length === 0) {
			return column;
		}

		const existingRefs = OverviewModel.BaseLinkedColumn.isAssignableFrom(column) ? column.linkReferences : [];
		const mergedRefs: OverviewModel.LinkReference[] = [...existingRefs, ...newRefs];

		return {
			...column,
			linkReferences: mergedRefs
		};
	});
}
