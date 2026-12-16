// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipGroupAnnotation, RelationshipGroupInformation } from "./relationshipAnnotations.js";

/**
 * Duplicated (not imported) from the legacy `cdm/commons/modelUtils.js` annotation resolvers:
 * those two helpers are dependency-free one-liners, and importing the legacy module here would
 * reintroduce a new-arch -> legacy coupling for the sake of two trivial lookups.
 */
function resolveAnnotation(dmElement: DocumentModel.Element, name: string): string {
	const value = resolveAnnotationOrUndefined(dmElement, name);

	if (typeof value !== "string") {
		throw new Error(`Annotation with name "${name}" is not of type string.`);
	}

	return value;
}

function resolveAnnotationOrUndefined(dmElement: DocumentModel.Element, name: string): string | undefined {
	return dmElement?.annotations?.find((annotation) => annotation.name === name)?.value;
}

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
