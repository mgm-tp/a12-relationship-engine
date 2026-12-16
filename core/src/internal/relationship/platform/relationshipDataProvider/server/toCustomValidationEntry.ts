// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { FormModelIndex } from "./formModelLookup.js";
import type { RelationshipServerError } from "./toRelationshipServerErrors.js";

const FALLBACK_ERROR_TEXT_KEY = "relationshipengine.error.server";

/**
 * Returns `undefined` when the form model has no element for that id - the error has nowhere to
 * render and the caller falls back to its own error handling.
 * @internal
 */
export function toCustomValidationEntryForElement(
	index: FormModelIndex,
	elementId: string,
	message: RelationshipServerError
): EngineStore.Validation.CustomEntry | undefined {
	const formModelPath = findCustomElementPathById(index, elementId);

	return formModelPath !== undefined ? buildCustomEntry(formModelPath, message) : undefined;
}

function buildCustomEntry(
	formModelPath: ModelPath,
	message: RelationshipServerError
): EngineStore.Validation.CustomEntry {
	const dataContext: EntityInstancePath = [];
	const errorTextKey = message.errorTextKey ?? FALLBACK_ERROR_TEXT_KEY;

	return {
		formModelPath,
		dataContext,
		validationMessages: [
			{
				customFormElement: formModelPath,
				dataContext,
				errorCode: message.errorCode ?? "",
				errorKey: errorTextKey,
				errorText: [{ key: errorTextKey, defaults: { [message.language]: message.errorText } }],
				severity: message.severity ?? "ERROR"
			}
		]
	};
}

/** The Form Engine removes an entry whose message list is empty; it never clears entries on its own. @internal */
export function toClearedCustomValidationEntryForElement(
	index: FormModelIndex,
	elementId: string,
	dataContext: EntityInstancePath = []
): EngineStore.Validation.CustomEntry | undefined {
	const formModelPath = findCustomElementPathById(index, elementId);

	return formModelPath !== undefined ? { formModelPath, dataContext, validationMessages: [] } : undefined;
}

function findCustomElementPathById(index: FormModelIndex, elementId: string): ModelPath | undefined {
	const path = index.pathById[elementId];

	return path !== undefined ? ModelPath.fromString(path) : undefined;
}
