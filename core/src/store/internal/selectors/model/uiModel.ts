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
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { isFormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { isRelationshipUiModel } from "../../../../models/index.js";
import type { RelationshipUiModel } from "../../../../models/index.js";
import { createSelector } from "../selector.js";

const RELATIONSHIP_UI_MODEL_TYPE = "relationship-ui";

/**
 * Selects relationship UI models referenced from an activity's form model.
 * @experimental
 */
export function uiModels(activityId: string): Selector<RelationshipUiModel[]> {
	return (state) => uiModelsReselect(state, activityId);
}

const uiModelsReselect = createSelector(
	[
		(state: object, activityId: string) => ClientModelSelectors.modelDescriptorsByActivityId(activityId)(state),
		(state: object) => ClientModelSelectors.models()(state)
	],
	(modelDescriptors, models): RelationshipUiModel[] => {
		const formModelDescriptor = modelDescriptors.find(({ modelType }) => modelType === "form");

		if (!formModelDescriptor) {
			return [];
		}

		const formModelRaw = models[formModelDescriptor.name];

		if (!isFormModel(formModelRaw)) {
			return [];
		}

		const uiModelRefs =
			formModelRaw.header.modelReferences?.filter(
				(ref) => ref.modelType === RELATIONSHIP_UI_MODEL_TYPE && ref.purpose === "relationship-ui"
			) ?? [];

		const result: RelationshipUiModel[] = [];

		for (const ref of uiModelRefs) {
			const model = models[ref.reference];

			if (isRelationshipUiModel(model)) {
				result.push(model);
			}
		}

		return result;
	}
);

/**
 * Selects a single relationship UI model by its model name.
 * @experimental
 */
export function uiModelByName(modelName: string): Selector<RelationshipUiModel | undefined> {
	return (state) => uiModelByNameReselect(state, modelName);
}

const uiModelByNameReselect = (state: object, modelName: string): RelationshipUiModel | undefined =>
	ClientModelSelectors.modelByName(modelName, isRelationshipUiModel)(state);
