// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { ModelMap, Selector } from "@com.mgmtp.a12.client/client-core";
import { Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { isFormModel, type FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import type { DocumentModel, IGeneratedCodeAccessor } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { RelationshipEngineDataHolder } from "../../dataHolder.js";
import { createSelector } from "../selector.js";

import { documentModelReference } from "./base.js";

/**
 * Bundle of a form model with document model and validator provider.
 * @experimental
 */
export interface LinkFormModel {
	readonly formModel: FormModel;
	readonly documentModel: DocumentModel;
	readonly validatorProvider: IGeneratedCodeAccessor;
}

/**
 * Selects the link form model for a data holder, looked up by its data holder descriptor.
 * @experimental
 */
export function linkFormModel(
	activityId: string,
	dataHolderDescriptor: Activity.DataHolderDescriptor
): Selector<LinkFormModel | undefined> {
	return (state) => linkFormModelReselect(state, activityId, dataHolderDescriptor);
}

const linkFormModelReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.modelGraph()(state),
		(state: object) => ClientModelSelectors.models()(state),
		(state: object, activityId: string, dataHolderDescriptor: Activity.DataHolderDescriptor) =>
			ActivitySelectors.activityPropById(activityId, (a) =>
				a.dataHolders
					.filter(
						(dh) =>
							RelationshipEngineDataHolder.AvailableItemsDataHolder.isInstance(dh) ||
							RelationshipEngineDataHolder.SelectedItemsDataHolder.isInstance(dh)
					)
					.find(Activity.DataHolder.hasDescriptor(dataHolderDescriptor))
			)(state)
	],
	(modelGraph, models, dataHolder): LinkFormModel | undefined => {
		const linkFormModelName = dataHolder?.slices.uiConfiguration.component?.linkFormModel;

		if (!linkFormModelName) {
			return undefined;
		}

		const match = modelGraph.genericModels?.find((gm) => gm.type === "form" && gm.modelId === linkFormModelName);

		if (!match) {
			return undefined;
		}

		const formModelRaw = models[match.modelId];

		if (!isFormModel(formModelRaw)) {
			return undefined;
		}

		return buildLinkFormModel(models, formModelRaw);
	}
);

/**
 * Looks up the link form model by explicit model name, without requiring a data holder.
 * @experimental
 */
export function linkFormModelByName(linkFormModelName: string | undefined): Selector<LinkFormModel | undefined> {
	return (state) => linkFormModelByNameReselect(state, linkFormModelName);
}

const linkFormModelByNameReselect = createSelector(
	[
		(state: object) => ClientModelSelectors.modelGraph()(state),
		(state: object) => ClientModelSelectors.models()(state),
		(_state: object, linkFormModelName: string | undefined) => linkFormModelName
	],
	(modelGraph, models, linkFormModelName): LinkFormModel | undefined => {
		if (!linkFormModelName) {
			return undefined;
		}

		const match = modelGraph.genericModels?.find((gm) => gm.type === "form" && gm.modelId === linkFormModelName);

		if (!match) {
			return undefined;
		}

		const formModelRaw = models[match.modelId];

		if (!isFormModel(formModelRaw)) {
			return undefined;
		}

		return buildLinkFormModel(models, formModelRaw);
	}
);

/** @internal */
export function buildLinkFormModel(models: ModelMap, formModelRaw: FormModel | undefined): LinkFormModel | undefined {
	if (!formModelRaw) {
		return undefined;
	}

	const documentModelName = documentModelReference(formModelRaw);

	if (!documentModelName) {
		return undefined;
	}

	const docModelRaw = models[documentModelName];

	if (!Model.isDocumentAndValidationModel(docModelRaw)) {
		return undefined;
	}

	const { generatedCodeAccessor: validatorProvider, ...documentModel } = docModelRaw;

	return { formModel: formModelRaw, documentModel, validatorProvider };
}
