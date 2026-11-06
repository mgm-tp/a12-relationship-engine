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

import type { ModelGraph } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type Models, findNotRelevantPaths } from "@com.mgmtp.a12.formengine/formengine-core";
import type { Document, DocumentModel, EntityInstancePath } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { assertObject } from "../../../shared/assertion.js";
import { comparePaths } from "../../../shared/utils.js";
import { isLinkDocGroup } from "../../cdmCommons/linkDocumentGroup.js";
import { isRelationshipGroup } from "../../cdmCommons/relationshipGroup.js";
import { findModelElementByPath } from "../../commons/modelUtils.js";
import type { CdmData } from "../cdmData.js";
import type { EntityInstance } from "../entityInstance.js";
import { setValue } from "../setValue.js";

/**
 * @internal
 *
 * Filters the cdm data by removing not relevant values. This also removes links from the dg.
 *
 * If regular group instances are marked as not relevant, we need to find the relsh group instances of first level
 * links nested within this group instance and remove them from the dg as well.
 *
 * A not relevant path reaching into a related document is truncated to the first relationship group on it, so that
 * the link is removed while the related document keeps its values. Relevance is scoped to the composition, whereas
 * the related document exists independently of it.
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
	const notRelevantPaths = dropDuplicatePaths(
		findNotRelevantPaths(cdd as Document, models).map((path) =>
			truncateAtFirstRelationshipGroup(path, originalCdmData.cddState.cdm)
		)
	)
		.sort(comparePaths)
		.reverse();
	const notRelevantEntityInstances: EntityInstance[] = notRelevantPaths.map((path) => ({
		path,
		value: undefined
	}));

	// Since we only remove elements, we don't need to hand in a filtered cdd.
	return notRelevantEntityInstances.reduce(
		(currentData, currentInstance) =>
			setValue(currentData, currentInstance.value, currentInstance.path, documentModels, modelGraph),
		originalCdmData
	);
}

/**
 * Shortens a path to its first relationship group instance, if it reaches into the related document below one.
 * Removing that instance unlinks the related document instead of clearing values inside it.
 *
 * Paths into the link document of a relationship group are left untouched, since those values belong to the link
 * rather than to the related document. Paths not crossing a relationship group are returned unchanged.
 */
function truncateAtFirstRelationshipGroup(path: EntityInstancePath, cdm: DocumentModel): EntityInstancePath {
	for (let length = 1; length < path.length; length++) {
		const ancestorPath = path.slice(0, length);
		const modelElement = findModelElementByPath(cdm, ancestorPath);

		if (modelElement !== undefined && isRelationshipGroup(modelElement)) {
			return pathLeadsIntoLinkDocument(path, length, cdm) ? path : ancestorPath;
		}
	}

	return path;
}

function pathLeadsIntoLinkDocument(
	path: EntityInstancePath,
	relationshipGroupLength: number,
	cdm: DocumentModel
): boolean {
	const childPath = path.slice(0, relationshipGroupLength + 1);
	const childElement = findModelElementByPath(cdm, childPath);

	return childElement !== undefined && isLinkDocGroup(childElement, childPath, cdm);
}

/** Truncation can map several not relevant paths onto the same relationship group instance. */
function dropDuplicatePaths(paths: EntityInstancePath[]): EntityInstancePath[] {
	const seen = new Set<string>();

	return paths.filter(function isFirstOccurrence(path) {
		const key = JSON.stringify(path);

		if (seen.has(key)) {
			return false;
		}

		seen.add(key);

		return true;
	});
}
