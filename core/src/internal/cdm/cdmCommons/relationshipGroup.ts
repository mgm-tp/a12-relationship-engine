// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdmCommons
 * @experimental
 */

import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { resolveAnnotation, resolveAnnotationOrUndefined } from "../commons/modelUtils.js";

import { type RelationshipGroupAnnotation, type RelationshipGroupInformation } from "./relationshipAnnotations.js";

/** @internal */
export function isRelationshipGroup(element: DocumentModel.Element): boolean {
	return (
		element.type === "Group" &&
		resolveAnnotationOrUndefined(element, "cdm.relationship") !== undefined &&
		resolveAnnotationOrUndefined(element, "cdm.targetDocumentModel") !== undefined
	);
}

/** @internal */
export function dmGroup2RelationshipGroupInfo(relationshipGroup: DocumentModel.Group): RelationshipGroupInformation {
	const relationship = resolveRelationshipGroupAnnotation(relationshipGroup, "cdm.relationship");
	const targetRole = resolveRelationshipGroupAnnotation(relationshipGroup, "cdm.targetRole");
	const sourceRole = resolveRelationshipGroupAnnotation(relationshipGroup, "cdm.sourceRole");
	const targetDocumentModel = resolveRelationshipGroupAnnotation(relationshipGroup, "cdm.targetDocumentModel");
	const multiplicity = relationshipGroup.repeatability;
	const cdmGroupName = relationshipGroup.name;
	return {
		relationship,
		sourceRole,
		targetRole,
		targetDocumentModel,
		cdmGroupName,
		multiplicity
	};
}

function resolveRelationshipGroupAnnotation(
	relationshipGroup: DocumentModel.Group,
	annotation: RelationshipGroupAnnotation
): string {
	return resolveAnnotation(relationshipGroup, annotation);
}

/** @internal */

export function findAllRelationshipGroups(documentModel: DocumentModel): DocumentModel.Group[] {
	return findRelshGroupsRecursively(documentModel.content.modelRoot);

	function findRelshGroupsRecursively(group: DocumentModel.Group): DocumentModel.Group[] {
		const relationshipGroups: DocumentModel.Group[] = [];
		if (isRelationshipGroup(group)) {
			relationshipGroups.push(group);
		}
		for (const element of group.elements) {
			if (element.type === "Group") {
				relationshipGroups.push(...findRelshGroupsRecursively(element));
			}
		}

		return relationshipGroups;
	}
}
