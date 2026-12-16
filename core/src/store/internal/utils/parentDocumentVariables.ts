// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { DOCUMENT_SERVICE } from "./documentService.js";

/**
 * See the Query Variables chapter of the documentation for the placeholder syntax, the key format
 * and the full resolution rules.
 *
 * @internal
 */
export namespace QueryVariables {
	/** Runtime variables map, keyed `` `${documentModelName}${fieldPath}` ``. */
	export type Values = Record<string, string | number>;

	export function forDocument(
		sourceDM: string,
		docRef: string | undefined,
		parentDocument: object | undefined,
		parentDocumentModel: DocumentModel | undefined
	): Values {
		const variables: Values = {};

		if (parentDocument && parentDocumentModel) {
			collectModelledFieldVariables(sourceDM, parentDocument, parentDocumentModel, variables);
		}

		if (docRef) {
			variables[sourceDocRefKey(sourceDM)] = docRef;
		}

		return variables;
	}

	/** Matches the variable syntax the migration tool's `sourceDocRefPlaceholder` emits: `${sourceDM, [/__meta/docRef]}`. */
	export function sourceDocRefKey(sourceDM: string): string {
		return `${sourceDM}/__meta/docRef`;
	}
}

function collectModelledFieldVariables(
	sourceDM: string,
	parentDocument: object,
	parentDocumentModel: DocumentModel,
	variables: QueryVariables.Values
): void {
	const formatted = DOCUMENT_SERVICE.formatDates(parentDocument, parentDocumentModel);

	// `modelRoot` has no key in the document instance, so the walk starts at the document itself.
	collectGroupVariables(parentDocumentModel.content.modelRoot, "", asGroupInstance(formatted), sourceDM, variables);
}

function collectGroupVariables(
	group: DocumentModel.Group,
	groupPath: string,
	groupInstance: Record<string, unknown> | undefined,
	sourceDM: string,
	variables: QueryVariables.Values
): void {
	for (const element of group.elements) {
		const elementPath = `${groupPath}/${element.name}`;
		const value = groupInstance?.[element.name];

		if (element.type === "Group") {
			// A repeatable group holds one instance per repetition, so there is no defined repetition to take.
			if (element.repeatability <= 1) {
				collectGroupVariables(element, elementPath, asGroupInstance(value), sourceDM, variables);
			}

			continue;
		}

		const resolved = fieldVariableValue(value);

		if (resolved !== unresolvable) {
			variables[`${sourceDM}${elementPath}`] = resolved;
		}
	}
}

const unresolvable = Symbol("unresolvable field value");

function fieldVariableValue(value: unknown): string | number | typeof unresolvable {
	if (typeof value === "number") {
		return value;
	}

	if (typeof value === "boolean") {
		return String(value);
	}

	if (typeof value === "string" && value !== "") {
		return value;
	}

	return unresolvable;
}

function asGroupInstance(value: unknown): Record<string, unknown> | undefined {
	return typeof value === "object" && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: undefined;
}
