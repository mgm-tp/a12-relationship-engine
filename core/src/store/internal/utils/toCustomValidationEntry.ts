/*
 * SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
 *
 * Copyright (c) 2012-2026 mgm technology partners GmbH
 *
 * Dual License
 * ------------
 * This source file is part of the mgm A12 Platform and available under
 * a choice of two different licenses:
 *
 * 1. Open-Source License - EUPL v1.2
 *    You may redistribute and/or modify this file under the terms of the
 *    European Union Public License, version 1.2 - see https://eupl.eu/.
 *
 * 2. Commercial License
 *    Alternatively, you may obtain a commercial license from
 *    mgm technology partners GmbH, that permits use of this software
 *    under different terms (including support and maintenance services).
 *
 *    Please contact a12-license@mgm-tp.com for more information.
 *
 * You must select and comply with exactly one of the above license options.
 *
 * Warranty Disclaimer (applies to either option)
 * ----------------------------------------------
 * THIS SOFTWARE IS PROVIDED "AS IS" AND WITHOUT WARRANTY OF ANY KIND,
 * WHETHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
 * OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NON-INFRINGEMENT, EXCEPT WHERE SUCH DISCLAIMERS ARE HELD TO BE
 * LEGALLY INVALID. SEE THE RESPECTIVE LICENSE TEXT FOR DETAILS.
 */

/**
 * @packageDocumentation
 * @module store
 */

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { EngineStore } from "@com.mgmtp.a12.formengine/formengine-core";
import type { EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { RelationshipUiModel } from "../../../models/index.js";

import type { FormModelIndex } from "./formModelLookup.js";

const FALLBACK_ERROR_TEXT_KEY = "relationshipengine.error.server";

/**
 * A relationship error as it is reported by the server, reduced to the fields
 * needed to render it on a Custom Screen Element.
 * @internal
 */
export interface RelationshipServerMessage {
	/** Id of the Relationship UI Model the error belongs to. */
	readonly uiModelId: string;
	/** Instance the element belongs to; empty unless it sits inside a repeat row. */
	readonly dataContext?: EntityInstancePath;
	/** Localization key of the message; a fallback is used when absent. */
	readonly errorTextKey?: string;
	/** Resolved text from the server, used as the default when the key has no translation. */
	readonly errorText: string;
	/** Language the server resolved `errorText` in. */
	readonly language: string;
	readonly errorCode?: string;
	readonly severity?: EngineStore.Validation.MessageSeverity;
}

/**
 * Returns `undefined` when the form model has no element for that UI model - the error has
 * nowhere to render and the caller falls back to its own error handling.
 * @internal
 */
export function toCustomValidationEntry(
	index: FormModelIndex,
	message: RelationshipServerMessage
): EngineStore.Validation.CustomEntry | undefined {
	const formModelPath = findCustomElementPath(index, message.uiModelId);

	return formModelPath !== undefined ? buildCustomEntry(formModelPath, message) : undefined;
}

/** Like {@link toCustomValidationEntry}, for an element addressed by its id (legacy bindings). @internal */
export function toCustomValidationEntryForElement(
	index: FormModelIndex,
	elementId: string,
	message: Omit<RelationshipServerMessage, "uiModelId">
): EngineStore.Validation.CustomEntry | undefined {
	const formModelPath = findCustomElementPathById(index, elementId);

	return formModelPath !== undefined ? buildCustomEntry(formModelPath, message) : undefined;
}

function buildCustomEntry(
	formModelPath: ModelPath,
	message: Omit<RelationshipServerMessage, "uiModelId">
): EngineStore.Validation.CustomEntry {
	const dataContext = message.dataContext ?? [];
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
export function toClearedCustomValidationEntry(
	index: FormModelIndex,
	uiModelId: string,
	dataContext: EntityInstancePath = []
): EngineStore.Validation.CustomEntry | undefined {
	return buildClearedEntry(findCustomElementPath(index, uiModelId), dataContext);
}

/** Like {@link toClearedCustomValidationEntry}, for an element addressed by its id (legacy bindings). @internal */
export function toClearedCustomValidationEntryForElement(
	index: FormModelIndex,
	elementId: string,
	dataContext: EntityInstancePath = []
): EngineStore.Validation.CustomEntry | undefined {
	return buildClearedEntry(findCustomElementPathById(index, elementId), dataContext);
}

function buildClearedEntry(
	formModelPath: ModelPath | undefined,
	dataContext: EntityInstancePath
): EngineStore.Validation.CustomEntry | undefined {
	return formModelPath !== undefined ? { formModelPath, dataContext, validationMessages: [] } : undefined;
}

function findCustomElementPath(index: FormModelIndex, uiModelId: string): ModelPath | undefined {
	const elementId = index.elementIdByUiModelId[uiModelId];

	return elementId !== undefined ? findCustomElementPathById(index, elementId) : undefined;
}

/** @internal */
export function findCustomElementPathById(index: FormModelIndex, elementId: string): ModelPath | undefined {
	const path = index.pathById[elementId];

	return path !== undefined ? ModelPath.fromString(path) : undefined;
}

/** @internal */
export function findUiModelIdsForRelationship(
	uiModels: readonly RelationshipUiModel[],
	relationshipName: string
): string[] {
	return uiModels
		.filter((uiModel) => uiModel.content.relationshipName === relationshipName)
		.map((uiModel) => uiModel.header.id);
}
