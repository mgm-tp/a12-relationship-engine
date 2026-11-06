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

import type { Model as BaseModel } from "@com.mgmtp.a12.base/base-model-api";
import type { Selector } from "@com.mgmtp.a12.client/client-core";
import { Activity, ActivityMap, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { isFormModel, type FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { isOverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { isQueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { buildFormModelIndex, type FormModelIndex } from "../../utils/formModelLookup.js";
import { createSelector } from "../selector.js";

/**
 * Selects the FormModelIndex built from the activity's form model; returns undefined when the model is not yet loaded.
 * @internal
 */
export function formModelIndex(activityId: string): Selector<FormModelIndex | undefined> {
	return (state) => formModelIndexReselect(state, activityId);
}

const formModelIndexReselect = createSelector(
	[
		(state: object, activityId: string) => {
			const activity = ActivitySelectors.activityById(activityId)(state);

			if (activity === undefined) {
				return undefined;
			}

			return formModelInScene(state, activityId, activity.descriptor.model);
		}
	],
	(formModel) => {
		if (!formModel) {
			return undefined;
		}

		return buildFormModelIndex(formModel);
	}
);

/**
 * Resolves the form model in the activity's scene, disambiguated from any other form descriptor there by the activity's own document model.
 * @internal
 */
export function formModelInScene(
	state: object,
	activityId: string,
	documentModel: string | undefined
): FormModel | undefined {
	return ClientModelSelectors.modelInScene({ activityId, modelType: "form", documentModel }, isFormModel)(state);
}

/**
 * Resolves the referenced document model name from a form/query model's header.
 * @internal
 */
export function documentModelReference({ header }: BaseModel): string | undefined {
	const ref = header.modelReferences?.find((x) => x.modelType === "document");

	return ref?.reference;
}

/**
 * Returns `true` when the SelectedItemsOverview query model carries `exclude: true`.
 * @experimental
 */
export function isExcludeMode(activityId: string, relationshipModel: string): Selector<boolean> {
	return (state) => isExcludeModeReselect(state, activityId, relationshipModel);
}

const isExcludeModeReselect = createSelector(
	[
		(state: object, activityId: string, relationshipModelName: string) =>
			ActivitySelectors.activityPropById(activityId, (a) =>
				a.dataHolders
					.filter(RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance)
					.find((dh) => dh.slices.uiConfiguration.relationshipName === relationshipModelName)
			)(state),
		(state: object) => ClientModelSelectors.models()(state)
	],
	(dataHolder, models): boolean => {
		if (!dataHolder || !RelationshipEngineDataHolder.Slices.isInstance(dataHolder.slices)) {
			return false;
		}

		const overviewModelName = dataHolder.slices.uiConfiguration.component?.selectedItemsOverviewModel;

		if (!overviewModelName) {
			return false;
		}

		const overviewModelRaw = models[overviewModelName];

		if (!overviewModelRaw || Model.Error.isInstance(overviewModelRaw) || !isOverviewModel(overviewModelRaw)) {
			return false;
		}

		const queryModelRef = overviewModelRaw.header.modelReferences?.find(
			(ref) => ref.purpose === "query-model-for-overview" && ref.modelType === "query"
		);

		if (!queryModelRef) {
			return false;
		}

		const queryModelRaw = models[queryModelRef.reference];

		return isQueryModel(queryModelRaw) && queryModelRaw.content.exclude === true;
	}
);

/**
 * Returns `true` when the activity uses CDM (Composed Document Model) functionality.
 *
 * An activity is considered a CDM activity when it has an instance descriptor set AND either:
 * - its form model references a document model listed in the model graph's `composeDocumentModels`, or
 * - its initiating (parent) activity already has CDM state initialised in its default data holder.
 * @experimental
 */
export function isCdmActivity(activityId: string): Selector<boolean> {
	return (state) => isCdmActivityReselect(state, activityId);
}

const isCdmActivityReselect = createSelector(
	[
		(state: object, activityId: string) => ActivitySelectors.activityById(activityId)(state),
		(state: object, activityId: string) => {
			const activity = ActivitySelectors.activityById(activityId)(state);

			return activity?.initiatingActivityId
				? ActivitySelectors.activityById(activity.initiatingActivityId)(state)
				: undefined;
		},
		(state: object, activityId: string) => resolveCdmName(state, activityId)
	],
	(activity, initiatingActivity, maybeCdmName): boolean => {
		if (!activity) {
			return false;
		}

		return (
			activity.descriptor.instance !== undefined &&
			(maybeCdmName !== undefined || isParentCdmActivity(initiatingActivity))
		);
	}
);

/**
 * Returns `true` when the given activity initiated the currently open dynamic link form.
 * @experimental
 */
export function isLinkFormRegionOwner(activityId: string): Selector<boolean> {
	return (state) => isLinkFormRegionOwnerReselect(state, activityId);
}

const isLinkFormRegionOwnerReselect = createSelector(
	[
		(state: object, activityId: string) => activityId,
		(state: object) => ActivityMap.toList(ActivitySelectors.activities()(state))
	],
	// Strict direct-initiator match only: ancestor matching (e.g. via `ActivitySelectors.initiatingPath`)
	// would also match the parent Screen that is a non-direct ancestor of the link-form activity,
	// recreating the exact duplication this selector exists to prevent.
	(activityId, activities): boolean =>
		activities.some((a) => a.descriptor.dynamicLinkForm === "true" && a.initiatingActivityId === activityId)
);

function resolveCdmName(state: object, activityId: string): string | undefined {
	const modelDescriptors = ClientModelSelectors.modelDescriptorsByActivityId(activityId)(state);
	const models = ClientModelSelectors.models()(state);
	const modelGraph = ClientModelSelectors.modelGraph()(state);

	const formModelDescriptor = modelDescriptors.find(({ modelType }) => modelType === "form");

	if (!formModelDescriptor) {
		return undefined;
	}

	const formModelRaw = models[formModelDescriptor.name];

	if (!isFormModel(formModelRaw)) {
		return undefined;
	}

	const documentModelName = documentModelReference(formModelRaw);

	if (!documentModelName) {
		return undefined;
	}

	return modelGraph.composeDocumentModels?.some((cdm) => cdm.modelId === documentModelName)
		? documentModelName
		: undefined;
}

function isParentCdmActivity(activity: Activity | undefined): boolean {
	if (activity === undefined) {
		return false;
	}

	const data = Activity.findDefaultDataHolder(activity)?.data;

	return typeof data === "object" && data !== null && "cddState" in data;
}
