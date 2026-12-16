// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { getModelReferences } from "../model-accessors/header-accessors.js";

import { findElementById, deserializeReferencedModel } from "./referenced-document-model-lookup.js";

/** Returns the generated-doc wrapper reference ID (____generated marker) from an overview model. */
export function findGeneratedDocModelId(overview: object): string | undefined {
	const generatedDocRef = getModelReferences(overview).find(
		(ref) =>
			ref.purpose === "document-model-for-overview" &&
			typeof ref.reference === "string" &&
			ref.reference.includes("____generated")
	);

	return generatedDocRef?.reference;
}

/** Returns true when elementId exists in rawReferencedDm as a Field, or as a Group matching the usageType filter. */
export function elementExistsInReferencedModel(
	rawReferencedDm: unknown,
	elementId: string,
	usageTypeFilter: readonly string[] | undefined,
	resolveModel: (id: string) => unknown
): boolean {
	const dm = deserializeReferencedModel(rawReferencedDm, resolveModel);
	const element = findElementById(dm, elementId);

	if (element === undefined) {
		return false;
	}

	if (element.type === "Field") {
		return true;
	}

	if (element.type === "Group" && usageTypeFilter !== undefined) {
		return usageTypeFilter.includes(element.usageType ?? "");
	}

	return false;
}

/** Replaces the `document-model-for-overview` reference with a `query-model-for-overview` reference. */
export function replaceDocumentModelForOverviewRefWithQueryRef(
	modelReferences: ReadonlyArray<{
		readonly purpose?: string;
		readonly modelType: string;
		readonly reference: string;
		readonly alias?: string;
	}>,
	queryModelId: string
): ReadonlyArray<{
	readonly purpose?: string;
	readonly modelType: string;
	readonly reference: string;
	readonly alias?: string;
}> {
	const queryReference = {
		purpose: "query-model-for-overview" as const,
		modelType: "query" as const,
		reference: queryModelId
	};
	const updatedRefs = modelReferences
		.filter((ref) => ref.purpose !== "document-model-for-overview")
		.map((ref) => (ref.purpose === "query-model-for-overview" ? queryReference : ref));

	if (!updatedRefs.some((ref) => ref.purpose === "query-model-for-overview")) {
		return [...updatedRefs, queryReference];
	}

	return updatedRefs;
}
