// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
