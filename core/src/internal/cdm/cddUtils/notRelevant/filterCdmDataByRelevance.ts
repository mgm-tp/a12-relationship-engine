// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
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
 * A not relevant related document element is replaced by its relationship group, so that the link is removed while the
 * related document keeps its values. Anything nested deeper inside the related document is left alone: relevance is
 * scoped to the composition, whereas the related document exists independently of it.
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

	const notRelevantPaths = findPathsToRemove(cdd as Document, models, originalCdmData.cddState.cdm);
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
 * @internal
 * Removes the not relevant instances from a cdd the same way {@link filterCdmDataByRelevance} does on save.
 */
export function filterCddByRelevance(cdd: Document, models: Models): Document {
	return findPathsToRemove(cdd, models, models.documentModel).reduce<Document>(
		(document, path) => removeInstance(document, path) as Document,
		cdd
	);
}

/**
 * @internal
 * Drops the dependencies on elements nested inside a related document, since the save ignores their relevance as well.
 */
export function removeRelatedDocumentDependencies(models: Models): Models {
	const { fieldConfiguration, groupConfiguration } = models.formModel.content;
	const fieldMap = Object.fromEntries(
		Object.entries(fieldConfiguration.fieldMap).map(([key, entry]) => {
			if (entry === undefined || !isInsideRelatedDocument(key, models.documentModel)) {
				return [key, entry];
			}

			const { dependentField, ...rest } = entry;

			return [key, rest];
		})
	);
	const groupMap = Object.fromEntries(
		Object.entries(groupConfiguration.groupMap).map(([key, entry]) => {
			if (entry === undefined || !isInsideRelatedDocument(key, models.documentModel)) {
				return [key, entry];
			}

			const { dependentGroup, ...rest } = entry;

			return [key, rest];
		})
	);

	return {
		...models,
		formModel: {
			...models.formModel,
			content: {
				...models.formModel.content,
				fieldConfiguration: { ...fieldConfiguration, fieldMap },
				groupConfiguration: { ...groupConfiguration, groupMap }
			}
		}
	};
}

function isInsideRelatedDocument(modelPath: string, cdm: DocumentModel): boolean {
	const path = ModelPath.fromString(modelPath).map(({ elementName }) => ({ elementName, index: 1 }));

	return resolvePathsToRemove(path, cdm).length === 0;
}

/** Not relevant field, relsh group and regular group instances, sorted to remove the last items first. */
function findPathsToRemove(cdd: Document, models: Models, cdm: DocumentModel): EntityInstancePath[] {
	return dropDuplicatePaths(findNotRelevantPaths(cdd, models).flatMap((path) => resolvePathsToRemove(path, cdm)))
		.sort(comparePaths)
		.reverse();
}

function removeInstance(value: unknown, path: EntityInstancePath): unknown {
	const [head, ...rest] = path;

	if (head === undefined || !isPlainRecord(value) || value[head.elementName] === undefined) {
		return value;
	}

	const child = value[head.elementName];

	if (Array.isArray(child)) {
		const position = head.index - 1;
		const items =
			rest.length === 0
				? child.filter((_, index) => index !== position)
				: child.map((item, index) => (index === position ? removeInstance(item, rest) : item));

		return { ...value, [head.elementName]: items };
	}

	if (rest.length === 0) {
		const { [head.elementName]: removed, ...others } = value;

		return others;
	}

	return { ...value, [head.elementName]: removeInstance(child, rest) };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @internal
 *
 * Resolves the paths to remove for one not relevant path.
 *
 * The related document element directly below a relationship group is replaced by that group instance, which unlinks
 * the related document instead of clearing its values. Paths nested deeper inside the related document yield nothing.
 *
 * Paths into the link document of a relationship group are kept, since those values belong to the link rather than
 * to the related document. Paths not crossing a relationship group are kept as well.
 */
export function resolvePathsToRemove(path: EntityInstancePath, cdm: DocumentModel): EntityInstancePath[] {
	for (let length = 1; length < path.length; length++) {
		const ancestorPath = path.slice(0, length);
		const modelElement = findModelElementByPath(cdm, ancestorPath);

		if (modelElement !== undefined && isRelationshipGroup(modelElement)) {
			if (pathLeadsIntoLinkDocument(path, length, cdm)) {
				return [path];
			}

			return path.length === length + 1 ? [ancestorPath] : [];
		}
	}

	return [path];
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
