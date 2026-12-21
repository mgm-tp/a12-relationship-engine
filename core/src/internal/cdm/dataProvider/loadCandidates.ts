// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { type SagaIterator } from "redux-saga";
import { call, put, type SagaGenerator, select, takeEvery } from "typed-redux-saga";
import { type Action } from "typescript-fsa";

import { ActivitySelectors, ModelSelectors, StoreSagas } from "@com.mgmtp.a12.client/client-core";
import { type FormModel, isFormModel } from "@com.mgmtp.a12.formengine/formengine-core";

import { assertObject } from "../../shared/assertion.js";
import { InternalModelSelectors } from "../../shared/selectors.js";
import { type Relationship } from "../../relationship/index.js";

import { CddActions } from "../cdd/redux/index.js";
import { initAndLoadCandidates, type MergePayload } from "../cdd/redux/actions.js";

export function* createCandidateDataHoldersSaga(): SagaIterator<void> {
	yield* takeEvery([CddActions.merge, CddActions.setSubActivityData], initializeAndLoadCandidateDataHolders);
}

function* initializeAndLoadCandidateDataHolders(action: Action<MergePayload>): SagaGenerator<void> {
	const activityId = action.payload.activityId;

	const activity = yield* select(ActivitySelectors.activityById(activityId));
	assertObject(activity);

	const modelDescriptor = {
		modelType: "form",
		documentModel: activity.descriptor.model
	};
	yield* call(
		StoreSagas.waitForStateChange,
		InternalModelSelectors.uiModelAndDocumentModelLoadedByActivityId(activity.id, modelDescriptor)
	);
	const scdmFormModel = yield* select(ModelSelectors.modelInScene({ activityId, ...modelDescriptor }, isFormModel));
	assertObject(scdmFormModel);

	const bindings = resolveBindings(scdmFormModel);
	const modelGraph = yield* select(ModelSelectors.modelGraph());
	const modelsInScene = yield* select(ModelSelectors.referencedModelsInScene(activityId));

	yield* put(initAndLoadCandidates({ activityId, bindings, modelGraph, modelsInScene }));
}

function resolveBindings(formModel: FormModel): Relationship.UiConfigurationBinding[] {
	const bcAnnotation = formModel.header.annotations?.find((a) => a.name === "bindingConfiguration")?.value;
	if (!bcAnnotation) {
		return [];
	}
	return JSON.parse(bcAnnotation) as Relationship.UiConfigurationBinding[];
}
