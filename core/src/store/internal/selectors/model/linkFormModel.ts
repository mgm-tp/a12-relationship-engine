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

import type { Selector } from "@com.mgmtp.a12.client/client-core";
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
);
