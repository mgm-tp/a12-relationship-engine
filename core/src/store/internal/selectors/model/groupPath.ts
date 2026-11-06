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

import type { ModelPath } from "@com.mgmtp.a12.base/base-model-api";
import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";
import { isFormModelDetachedRepeat } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { findFormElementByUiModelId } from "../../utils/formModelLookup.js";
import { parseInstanceId } from "../../utils/instanceId.js";
import { createSelector } from "../selector.js";

import { rootDocumentModel } from "./documentModel.js";
import type { RootDocumentModel } from "./types.js";

/**
 * Selects the group path for a data holder; resolves DetachedRepeat or dropdown paths.
 * @experimental
 */
export function groupPath(
	activityId: string,
	dataHolderDescriptor: Activity.DataHolderDescriptor
): Selector<ModelPath | undefined> {
	return (state) => groupPathReselect(state, activityId, dataHolderDescriptor);
}

const groupPathReselect = createSelector(
	[
		(state: object, activityId: string, dataHolderDescriptor: Activity.DataHolderDescriptor) =>
			ActivitySelectors.activityPropById(activityId, (a) =>
				a.dataHolders
					.filter(
						(dh) =>
							RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh) ||
							RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh) ||
							RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dh)
					)
					.find(Activity.DataHolder.hasDescriptor(dataHolderDescriptor))
			)(state),
		(state: object, activityId: string) => FormEngineSelectors.models(activityId)(state)?.formModel,
		(state: object, activityId: string) => rootDocumentModel(activityId)(state)
	],
	(dataHolder, formModel, rootDocModel): ModelPath | undefined => {
		if (!dataHolder) {
			return undefined;
		}

		const uiModelName = parseInstanceId(dataHolder.slices.id)?.uiModelName;

		if (!formModel || !uiModelName) {
			return undefined;
		}

		const boundElement = findFormElementByUiModelId(formModel, uiModelName);

		if (isFormModelDetachedRepeat(boundElement)) {
			return boundElement.groupPath;
		}

		if (RelationshipEngineDataHolder.DropdownSelectionDataHolder.isInstance(dataHolder)) {
			return resolveDropdownGroupPath(rootDocModel, dataHolder.slices.uiConfiguration.relationshipName);
		}

		return undefined;
	}
);

function resolveDropdownGroupPath(
	rootDocModel: RootDocumentModel | undefined,
	relationshipName: string
): ModelPath | undefined {
	if (!rootDocModel) {
		return undefined;
	}

	const documentModel = rootDocModel.documentModel;
	const isCdm = documentModel.header.annotations?.some((a) => a.name === "cdm.queryRoot") ?? false;

	if (!isCdm) {
		return [{ elementName: documentModel.content.modelRoot.name }];
	}

	return findGroupPathByRelationship(documentModel.content.modelRoot, relationshipName, []);
}

function findGroupPathByRelationship(
	group: DocumentModel.Group,
	relationshipName: string,
	currentPath: ModelPath
): ModelPath | undefined {
	for (const element of group.elements) {
		if (element.type !== "Group") {
			continue;
		}

		const childGroup = element as DocumentModel.Group;
		const cdmRelationship = childGroup.annotations?.find((a) => a.name === "cdm.relationship")?.value;
		const childPath = [...currentPath, { elementName: childGroup.name }];

		if (cdmRelationship === relationshipName) {
			return childPath;
		}

		const found = findGroupPathByRelationship(childGroup, relationshipName, childPath);

		if (found) {
			return found;
		}
	}

	return undefined;
}

/**
 * @internal Not exported via ModelSelectors; retained as a module-level export solely for its dedicated test.
 */
export function groupPathByRelationship(activityId: string, relationshipName: string): Selector<ModelPath | undefined> {
	return (state) => groupPathByRelationshipReselect(state, activityId, relationshipName);
}

const groupPathByRelationshipReselect = (
	state: object,
	activityId: string,
	relationshipName: string
): ModelPath | undefined => resolveDropdownGroupPath(rootDocumentModel(activityId)(state), relationshipName);
