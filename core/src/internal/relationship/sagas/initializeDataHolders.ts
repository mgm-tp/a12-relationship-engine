// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { put, call, select, takeEvery, type SagaGenerator } from "typed-redux-saga";

import {
	StoreSagas,
	ModelSelectors,
	ActivityActions,
	ActivitySelectors,
	type ApplicationSaga
} from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import { CddSelectors } from "../../cdm/cdd/redux/index.js";
import { InternalModelSelectors } from "../../shared/selectors.js";
import { RelationshipActions } from "../actions.js";
import { Relationship } from "../relationship.js";
import { RelationshipSelectors } from "../selectors.js";

/** @internal */
export function* initializeDataHoldersSaga(config: ApplicationSaga.Configuration): SagaGenerator<void> {
	yield* takeEvery(
		(a: { type: string }) =>
			ActivityActions.push.match(a) || (ActivityActions.cancel.match(a) && a.payload.replacementActivity !== undefined),
		initializeDataHoldersAndLoadMissingData,
		config
	);
}

function* initializeDataHoldersAndLoadMissingData(
	config: ApplicationSaga.Configuration,
	action: Action<ActivityActions.PushPayload> | Action<ActivityActions.CancelPayload>
): SagaGenerator<void> {
	const activityId = ActivityActions.cancel.match(action)
		? action.payload.replacementActivity?.id
		: action.payload.activity.id;

	if (activityId === undefined) {
		throw new Error(`No activity found`);
	}

	// prevent loading of candidates/links in case of CDM
	if (yield* select(CddSelectors.isCddActivity, activityId)) {
		return;
	}

	try {
		const success = yield* call(waitForFormModelLoading, activityId);

		if (success) {
			const instances = selectFromState(activityId, yield* select());

			yield* put(
				RelationshipActions.Commands.createInstanceDataholders({
					activityId,
					instances
				})
			);
		}
	} catch (error) {
		yield* put(ActivityActions.error({ activityId, error, operationType: "loading" }));
	}
}

function* waitForFormModelLoading(activityId: string): SagaGenerator<boolean> {
	const modelDescriptors = yield* select(ModelSelectors.modelDescriptorsByActivityId(activityId));
	const formModelDescriptors = modelDescriptors.filter((md) => md.modelType === "form");

	// The Form Model has to be loaded before we can access the binding
	// configuration, because the binding config is embedded inside it.
	for (const modelDescriptor of formModelDescriptors) {
		yield* call(
			StoreSagas.waitForStateChange,
			InternalModelSelectors.uiModelAndDocumentModelLoaded(modelDescriptor.name)
		);
	}

	const bindings = yield* select(RelationshipSelectors.relationshipBindings({ activityId }));

	return bindings.length > 0;
}

function selectFromState(activityId: string, state: object): RelationshipActions.Commands.BindingInstance[] {
	const activity = ActivitySelectors.activityById(activityId)(state);

	if (activity === undefined) {
		throw new Error(`No activity found for id ${activityId}.`);
	}

	if (activity.descriptor.instance === undefined) {
		throw new Error(
			"The relationship feature relies on the instance property. " +
				"It expects the sourceDocId as part of it, e.g. DomainProduct/15"
		);
	}

	const sourceDocId = activity.descriptor.instance;

	const bindings = RelationshipSelectors.relationshipBindings({ activityId })(state);

	return bindings.map((b) => {
		const models = RelationshipSelectors.overviewModels({
			activityId,
			componentConfig: b.details.components[0],
			resultDocumentModelType: "candidate"
		})(state);

		return {
			elementId: b.elementId,
			details: b.details,
			sourceDocId,
			relationshipModel: ModelSelectors.modelByName(
				b.details.relationshipName,
				Relationship.isRelationshipModel
			)(state),
			overviewModel: models.loadingState === "loaded" ? models.overviewModel : undefined,
			documentModel: models.loadingState === "loaded" ? models.documentModel : undefined
		};
	});
}
