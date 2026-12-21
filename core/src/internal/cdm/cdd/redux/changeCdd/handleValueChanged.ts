// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import {
	type DocumentModel,
	type EntityInstancePath,
	type GroupInstance
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertCondition, assertObject, assertObjectType } from "../../../../shared/assertion.js";
import { DocumentUtils } from "../../../../shared/utils.js";
import { type CdmData } from "../../../cddUtils/cdmData.js";
import { type PresentRelationshipsCache, setValue } from "../../../cddUtils/setValue.js";
import { DOCUMENT_SERVICE } from "../../../cdmCommons/documentService.js";

import { type ScdmDataHolderShape } from "../dhReducersImpl.js";

import { type HandleArgs } from "./handleArgs.js";

/**
 * @internal
 *
 * Handles a value change in the cdd by applying the equivalent document change
 * to the DG and updating the cdd afterwards
 *
 * This also works for attachments in the sense that the value changes for the
 * attachment fields can be handled.
 */
export function handleValueChanged(initialState: ScdmDataHolderShape, args: HandleArgs): ScdmDataHolderShape {
	const { document, documentModels, modelGraph, change, cache } = args;

	const initialData = initialState.data;
	if (!initialData) {
		return initialState;
	}

	assertCondition(
		change.type === "ValueChanged" || change.type === "GroupRemoved",
		"Change type doesn't fit handle function!"
	);
	const path = change.path;

	const cdmData: CdmData = {
		documentGraph: initialData.documentGraph,
		changeLog: initialData.changeLog,
		cddState: initialData.cddState
	};

	const updateValue =
		change.type === "GroupRemoved" ? undefined : DOCUMENT_SERVICE.getAssignedObject(document as GroupInstance, path);
	if (DocumentUtils.isGroupInstances(updateValue) && updateValue.length !== 0) {
		throw new Error("Can only handle case of removing all instances of a group.");
	}

	const updatedData = DocumentUtils.isGroupInstances(updateValue)
		? removeAllGroupInstances(cdmData, path, documentModels, modelGraph, cache)
		: setValue(cdmData, updateValue, path, documentModels, modelGraph, undefined, cache);

	return {
		...initialState,
		data: updatedData
	};
}

function removeAllGroupInstances(
	data: CdmData,
	path: EntityInstancePath,
	documentModels: DocumentModel[],
	modelGraph: ModelGraph,
	cache?: PresentRelationshipsCache
): CdmData {
	const cdd = data.cddState.cachedCdd?.cdd;
	assertObject(cdd, "Expected cachedCdd to exist.");

	const existingInstances = DOCUMENT_SERVICE.getAssignedObject(cdd, path);
	assertObjectType(existingInstances, DocumentUtils.isGroupInstances, "Expected group instances.");

	const removalPaths = [...Array(existingInstances.length).keys()].map((i) => [
		...path.slice(0, -1),
		{ elementName: path[path.length - 1].elementName, index: i + 1 }
	]);

	return removalPaths.reduce(
		(currentData, currentPath) =>
			setValue(currentData, undefined, currentPath, documentModels, modelGraph, undefined, cache),
		data
	);
}
