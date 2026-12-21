// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { DocumentPath } from "@com.mgmtp.a12.formengine/formengine-core";
import {
	type DocumentModel,
	type EntityInstancePath,
	type FieldInstanceValue,
	type GroupInstance
} from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/index.js";

import { assertObjectType } from "../../shared/assertion.js";
import { DocumentUtils } from "../../shared/utils.js";

import { findModelElementByPath } from "../commons/modelUtils.js";

import { type CdmData } from "./cdmData.js";
import { type PresentRelationshipsCache } from "./setValue.js";
import { setValuesOfGroupInstance } from "./setValuesOfGroupInstance.js";

/**
 * Adds the provided group instance to the given data by adding it to the dg
 * document determined by the given path and updating the cdd afterwards.
 *
 * The update is achieved by recursively walking over all elements in the
 * provided group instance starting with the instance itself and applying a
 * value change to the data for each element, creating sub documents on the way
 * if needed.
 *
 * @experimental
 * @internal
 */
export function addGroupInstance(
	data: CdmData,
	value: Readonly<GroupInstance> | FieldInstanceValue | undefined,
	path: EntityInstancePath,
	documentModels: DocumentModel[],
	modelGraph: ModelGraph,
	cache?: PresentRelationshipsCache
): CdmData {
	const cdm = data.cddState.cdm;

	assertObjectType(value, DocumentUtils.isGroupInstance, `group not found: ${DocumentPath.toString(path)}`);

	const modelElement = findModelElementByPath(cdm, path);
	if (!modelElement || modelElement.type !== "Group") {
		throw new Error(`Could not find group for path '${path}'`);
	}

	return setValuesOfGroupInstance(data, value, path, modelElement, documentModels, modelGraph, undefined, cache);
}
