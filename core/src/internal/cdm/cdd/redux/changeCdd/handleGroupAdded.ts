// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import fastDeepEqual from "fast-deep-equal";

import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";
import { type GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertCondition, assertObjectType } from "../../../../shared/assertion.js";
import { DocumentUtils } from "../../../../shared/utils.js";
import { addGroupInstance } from "../../../cddUtils/addGroupInstance.js";
import { type CdmData } from "../../../cddUtils/cdmData.js";
import { DOCUMENT_SERVICE } from "../../../cdmCommons/documentService.js";

import { type ScdmDataHolderShape } from "../dhReducersImpl.js";

import { type HandleArgs } from "./handleArgs.js";

/**
 * We can assume the following precondition is met:
 *
 * The added object cannot contain nested objects representing relationships
 *
 * Therefore, a single new document must be added and linked to the parent
 * document.
 *
 * Note: The FE document actually contains empty groups. They are removed
 * again because they might actually belong to sub-docs.
 */
/** @internal */
export function handleGroupAdded(initialState: ScdmDataHolderShape, args: HandleArgs): ScdmDataHolderShape {
	const { document, documentModels, modelGraph, change } = args;

	const initialData = initialState.data;
	if (!initialData) {
		return initialState;
	}

	assertCondition(change.type === "GroupAdded", "Change type doesn't fit handle function!");
	const path = change.path;

	const cdmData: CdmData = {
		documentGraph: initialData.documentGraph,
		changeLog: initialData.changeLog,
		cddState: initialData.cddState
	};

	// obtain new group instance from changed document
	const addedGroupInstance = DOCUMENT_SERVICE.getAssignedObject(document as GroupInstance, path);
	assertObjectType(
		addedGroupInstance,
		DocumentUtils.isGroupInstance,
		`group not found: ${DocumentPath.toString(path)}`
	);

	const updatedData = addGroupInstance(
		cdmData,
		addedGroupInstance,
		change.path,
		documentModels,
		modelGraph,
		args.cache
	);

	return {
		...initialState,
		data: {
			...updatedData
		},
		dirty: linksHaveChanged(initialData, updatedData) || initialState.dirty
	};
}

function linksHaveChanged(prevData: CdmData, nextData: CdmData): boolean {
	return !fastDeepEqual(prevData.documentGraph.links.byId, nextData.documentGraph.links.byId);
}
