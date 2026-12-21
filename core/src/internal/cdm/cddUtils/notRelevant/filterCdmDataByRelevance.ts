// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { findNotRelevantPaths, type Models } from "@com.mgmtp.a12.formengine/formengine-core";
import { type Document, type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

import { assertObject } from "../../../shared/assertion.js";
import { comparePaths } from "../../../shared/utils.js";

import { type CdmData } from "../cdmData.js";
import { type EntityInstance } from "../entityInstance.js";
import { createPresentRelationshipsCache, setValue } from "../setValue.js";

/**
 * @internal
 *
 * Filters the cdm data by removing not relevant values. This also removes links from the dg.
 *
 * If regular group instances are marked as not relevant, we need to find the relsh group instances of first level
 * links nested within this group instance and remove them from the dg as well.
 *
 * @param originalCdmData
 * @param models the form and document model (cdm) needed to determine not relevant fields
 * @param documentModels the document models loaded for the scene
 * @param modelGraph the model graph containing the relationship models
 * @returns the cdm data with the filtered cdd and dg
 */
export function filterCdmDataByRelevance(
	originalCdmData: CdmData,
	models: Models,
	documentModels: DocumentModel[],
	modelGraph: ModelGraph
): CdmData {
	const cdd = originalCdmData.cddState.cachedCdd?.cdd;
	assertObject(cdd, "Expected a cached cdd to exist.");

	// not relevant field, relsh group and regular group instances
	// sorted to remove the last items first
	const notRelevantPaths = findNotRelevantPaths(cdd as Document, models)
		.sort(comparePaths)
		.reverse();
	const notRelevantEntityInstances: EntityInstance[] = notRelevantPaths.map((path) => ({
		path,
		value: undefined
	}));

	// Since we only remove elements, we don't need to hand in a filtered cdd.
	const cache = createPresentRelationshipsCache();
	return notRelevantEntityInstances.reduce(
		(currentData, currentInstance) =>
			setValue(currentData, currentInstance.value, currentInstance.path, documentModels, modelGraph, undefined, cache),
		originalCdmData
	);
}
