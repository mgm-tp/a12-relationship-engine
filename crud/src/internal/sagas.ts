// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { put, call, select, takeLatest, type SagaGenerator } from "typed-redux-saga";

import {
	ActivitySagas,
	ModelSelectors,
	ActivityActions,
	ActivitySelectors,
	NEW_INSTANCE_IDENTIFIER
} from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import { OverviewActivity } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

import { CRUDActions } from "./actions.js";
import { assertObject } from "./utils/assertion.js";

const logger = LoggerFactory.getLogger("extensions/crud");

/** @internal */
export function* createNewDocumentSaga(): SagaGenerator<void> {
	yield* takeLatest(CRUDActions.createNewDocument, createNewDocument);
}

/** @internal */
export function* selectRowSaga(): SagaGenerator<void> {
	yield* takeLatest(CRUDActions.selectRow, selectRow);
}

/** @internal */
export function* deleteRowSaga(): SagaGenerator<void> {
	yield* takeLatest(CRUDActions.deleteRow, deleteRow);
}

/** @internal */
export function* createNewDocument(action: Action<CRUDActions.CreateNewDocumentPayload>): SagaGenerator<void> {
	const activity = yield* select(ActivitySelectors.activityById(action.payload.activityId));

	if (activity === undefined) {
		throw new Error(`Activity [id: ${action.payload.activityId}] does not exist in the store anymore.`);
	}

	logger.info("create new document");

	const activityDescriptor = {
		...activity.descriptor,
		model: action.payload.model,
		instance: NEW_INSTANCE_IDENTIFIER
	};

	const createActivity = ActivityActions.create({
		activityDescriptor,
		initiatingActivityId: action.payload.activityId
	});

	yield* call(cancelDocumentActivityIfPresent, activity.id, createActivity);
}

function* selectRow(action: Action<CRUDActions.SelectRowPayload>): SagaGenerator<void> {
	const { instanceId, activityId } = action.payload;
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (activity === undefined) {
		throw new Error(`Activity [id: ${activityId}] does not exist in the store anymore.`);
	}

	logger.info("open document");

	if (!OverviewActivity.Data.DocumentListData.isInstance(activity.dataHolders[0].data)) {
		throw new Error(`Activity [id: ${activityId}] does not contain a document list.`);
	}

	const documents = activity.dataHolders[0].data.documents;
	const modelId = documents?.find((item) => item?.id === instanceId)?.modelId;

	if (modelId === undefined) {
		throw new Error(`Cannot find modelId for document ${instanceId}, activity [id: ${activityId}]`);
	}

	const modelGraph = yield* select(ModelSelectors.modelGraph());

	const root = modelGraph.composeDocumentModels.find((cdm) => cdm.modelId === modelId)?.rootDocumentModelId;

	// when selecting rows from a CDM overview, model will always reference the CDM
	// when modelId is a CDM, derive the concrete model from the instance id
	const modelIdToUse = root ? extractModelFromInstance(instanceId) : modelId;

	const activityDescriptor = {
		...activity.descriptor,
		instance: instanceId,
		model: modelIdToUse
	};

	const createActivity = ActivityActions.create({
		activityDescriptor,
		initiatingActivityId: activityId
	});

	yield* call(cancelDocumentActivityIfPresent, activityId, createActivity);
}

function* deleteRow(action: Action<CRUDActions.DeleteRowPayload>): SagaGenerator<void> {
	const { activityId, instanceId } = action.payload;
	const activity = yield* select(ActivitySelectors.activityById(activityId));

	if (activity === undefined) {
		throw new Error(`Activity [id: ${activityId}] not found.`);
	}

	const activityWithInstance = yield* select(ActivitySelectors.childActivityWithInstance(activity.id));

	if (activityWithInstance?.descriptor.instance === instanceId) {
		logger.log("Cancel document before delete");

		yield* put(ActivityActions.cancelRequested({ activityIds: [activityWithInstance.id] }));

		const cancelled = yield* call(ActivitySagas.waitForResponseCancelRequested);

		if (!cancelled) {
			return;
		}
	}

	yield* put(ActivityActions.removeData({ instanceId, activityId }));
}

function* cancelDocumentActivityIfPresent(
	activityId: string,
	action: Action<ActivityActions.PushPayload>
): SagaGenerator<void> {
	const activity = yield* select(ActivitySelectors.activityById(activityId));
	assertObject(activity);

	const activityWithInstance = yield* select(ActivitySelectors.childActivityWithInstance(activity.id));

	if (activityWithInstance) {
		logger.log("cancel document");

		yield* put(
			ActivityActions.cancelRequested({
				activityIds: [activityWithInstance.id],
				replacementActivity: action.payload.activity
			})
		);

		const cancelled = yield* call(ActivitySagas.waitForResponseCancelRequested);

		if (!cancelled) {
			return;
		}
	} else {
		yield* put(action);
	}
}

function extractModelFromInstance(instanceId: string): string {
	return instanceId.split("/")[0];
}
