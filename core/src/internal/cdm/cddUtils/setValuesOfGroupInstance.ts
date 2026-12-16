// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type {
	DocumentModel,
	GroupInstance,
	EntityInstancePath,
	FieldInstanceValue
} from "@com.mgmtp.a12.kernel/kernel-md-facade";

import type { CdmData } from "./cdmData.js";
import { DocumentQuery } from "./documentQuery.js";
import type { EntityInstance } from "./entityInstance.js";
import { getUpdateValue } from "./getUpdateValue.js";
import { setValue, type PresentRelationshipsCache } from "./setValue.js";

/** @internal */
export function setValuesOfGroupInstance(
	data: CdmData,
	groupInstance: GroupInstance,
	groupInstancePath: EntityInstancePath,
	group: DocumentModel.Group,
	documentModels: DocumentModel[],
	modelGraph: ModelGraph,
	mode?: "initializing",
	cache?: PresentRelationshipsCache
): CdmData {
	const entityInstancesToAdd: EntityInstance[] = [];

	function visitor(visit: {
		path: EntityInstancePath;
		element?: GroupInstance | FieldInstanceValue;
		modelElement: DocumentModel.Element;
	}): void {
		const { path, element, modelElement } = visit;

		const value = getUpdateValue(modelElement.type, element);

		if (value !== undefined) {
			entityInstancesToAdd.push({
				path: [...groupInstancePath, ...path],
				value
			});
		}
	}

	DocumentQuery.walk(groupInstance, group, visitor);

	return entityInstancesToAdd.reduce(
		(currentData: CdmData, currentInstance: EntityInstance, currentIndex: number) =>
			setValue(
				currentData,
				currentInstance.value,
				currentInstance.path,
				documentModels,
				modelGraph,
				mode === "initializing" || currentIndex > 0 ? "heterogeneityTypeUnknown" : undefined,
				cache
			),
		data
	);
}
