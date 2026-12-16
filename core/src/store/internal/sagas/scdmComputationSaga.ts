// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import deepEqual from "fast-deep-equal";
import type { SagaGenerator } from "typed-redux-saga";
import { put, call, select, takeEvery } from "typed-redux-saga";

import { Model, Activity, ModelSelectors, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import {
	Change,
	type FormModel,
	computeDocument,
	UiStateSelectors,
	type EngineStore,
	type ValueChanged,
	preProcessDocument,
	FormEngineSelectors,
	type ReadonlyObjectMap,
	Commands as FormEngineCommands
} from "@com.mgmtp.a12.formengine/formengine-core";
import type { GroupInstance } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import { LoggerFactory } from "@com.mgmtp.a12.utils/utils-logging";

import { RelationshipEngineActions } from "../actions.js";
import { RelationshipEngineDataHolder } from "../dataHolder.js";
import type { RelationshipEngineMiddlewareOptions } from "../middlewares/types.js";
import { DocumentSelectors } from "../selectors/document.js";
import { ModelSelectors as REModelSelectors } from "../selectors/model.js";
import { DocumentGraph } from "../state.js";
import { isDraftingDocRef } from "../utils/linkIdAndDocRef.js";
import { runScdmComputation } from "../utils/scdmComputation.js";
import { toCdd } from "../utils/toCdd.js";
import { toComputedChanges } from "../utils/toComputedChanges.js";

const logger = LoggerFactory.getLogger("RelationshipEngine.cdm.computation");

export function* scdmComputationSaga(options?: RelationshipEngineMiddlewareOptions): SagaGenerator<void> {
	yield* takeEvery(RelationshipEngineActions.Commands.mergeChangelog, handleMergeChangelog);
	yield* takeEvery(RelationshipEngineActions.Commands.setDataHolders, handleSetDataHolders);

	yield* takeEvery(RelationshipEngineActions.Events.scdmComputation.started, (a) => {
		return handleScdmComputationStarted(a, options);
	});
}

function* handleMergeChangelog(
	action: Action<RelationshipEngineActions.Commands.MergeChangelogPayload>
): SagaGenerator<void> {
	const { activityId } = action.payload;
	yield* runScdmComputation(activityId);
}

function* handleSetDataHolders(
	action: Action<RelationshipEngineActions.Commands.SetDataHoldersPayload>
): SagaGenerator<void> {
	if (hasDocumentGraphDataUpdate(action.payload)) {
		yield* runScdmComputation(action.payload.activityId);
	}
}

function* handleScdmComputationStarted(
	action: Action<RelationshipEngineActions.Events.ScdmComputation.Param>,
	options?: RelationshipEngineMiddlewareOptions
): SagaGenerator<void> {
	const { activityId } = action.payload;
	const isCdm: boolean = yield* select(REModelSelectors.isCdmActivity(activityId));

	if (!isCdm) {
		logger.error(`Error during SCDM computation for activity ${activityId}, not a CDM activity`);
		yield* put(
			RelationshipEngineActions.Events.scdmComputation.failed({
				params: { activityId },
				error: new Error(`SCDM computation requested for non-CDM activity: ${activityId}`)
			})
		);

		return;
	}

	yield* call(executeScdmComputation, activityId, options);
}

function hasDocumentGraphDataUpdate(payload: RelationshipEngineActions.Commands.SetDataHoldersPayload): boolean {
	return payload.dataHolders.some((update) => isDocumentGraphUpdate(update) && update.data !== undefined);
}

type Messages = ReadonlyObjectMap<EngineStore.Validation.Entry>;
const EMPTY_MESSAGES: Messages = {} as Messages;

function isDocumentGraphUpdate(update: RelationshipEngineActions.Commands.UpdatedDataHolder): boolean {
	return update.descriptor.feature === "relationship" && update.descriptor.type === "document_graph";
}

function* executeScdmComputation(
	activityId: string,
	options?: RelationshipEngineMiddlewareOptions
): SagaGenerator<void> {
	try {
		const activity = yield* select(ActivitySelectors.activityById(activityId));

		if (!activity) {
			logger.error(`Error during SCDM computation for activity ${activityId}: Activity not found`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`Activity not found: ${activityId}`)
				})
			);

			return;
		}

		const defaultDataHolder = Activity.findDefaultDataHolder(activity);

		if (!defaultDataHolder || defaultDataHolder.loadingState === "loading") {
			logger.error(`Error during SCDM computation for activity ${activityId}: Default data holder not ready`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`Default data holder not ready for activity: ${activityId}`)
				})
			);

			return;
		}

		const documentGraphDataHolder = activity.dataHolders?.find(
			RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance
		);

		if (!documentGraphDataHolder || documentGraphDataHolder.loadingState !== "loaded") {
			logger.error(`Error during SCDM computation for activity ${activityId}: Document graph data holder not ready`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`Document graph data holder not ready for activity: ${activityId}`)
				})
			);

			return;
		}

		const { cdmName } = documentGraphDataHolder.slices;

		if (!cdmName) {
			logger.error(`Error during SCDM computation for activity ${activityId}: CDM name missing from data holder`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`CDM name missing from document graph data holder for activity: ${activityId}`)
				})
			);

			return;
		}

		const cdmModel = yield* select(ModelSelectors.modelByName(cdmName, Model.isDocumentModel));

		if (!cdmModel) {
			logger.error(`Error during SCDM computation for activity ${activityId}: CDM model not found`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`CDM model not found for activity: ${activityId}`)
				})
			);

			return;
		}

		const engineState = yield* select(FormEngineSelectors.engineState(activityId));

		const validatorProvider = engineState?.models?.validatorProvider;
		const formModel = engineState?.models?.formModel;
		const documentModel = engineState?.models?.documentModel;

		if (!validatorProvider || !formModel || !documentModel) {
			logger.error(`Error during SCDM computation for activity ${activityId}: models state not available`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`Engine models not available for activity: ${activityId}`)
				})
			);

			return;
		}

		const inputMessages = engineState ? UiStateSelectors.messages()(engineState) : EMPTY_MESSAGES;

		const documentGraph = documentGraphDataHolder.data;
		const documentGraphWithoutCddRoot = {
			...documentGraph,
			documents: {
				byDocRef: {
					...documentGraph.documents.byDocRef,
					[DocumentGraph.ROOT_DOC_REF]: {
						docRef: DocumentGraph.ROOT_DOC_REF,
						document: {},
						documentModelName: "cddDocument",
						loadingState: "loaded"
					} satisfies DocumentGraph.Document
				}
			}
		};
		const rootDocRef = yield* select(DocumentSelectors.rootDocRef(activityId));

		if (!rootDocRef) {
			logger.error(`Error during SCDM computation for activity ${activityId}: Root doc ref not available`);
			yield* put(
				RelationshipEngineActions.Events.scdmComputation.failed({
					params: { activityId },
					error: new Error(`Root doc ref not available for activity: ${activityId}`)
				})
			);

			return;
		}

		let updatedDocument = toCdd(documentGraphWithoutCddRoot, rootDocRef, cdmModel.content.modelRoot) as GroupInstance;

		let computedMessages: Messages = EMPTY_MESSAGES;
		let computedChanges: ReadonlyObjectMap<Change> = {};
		const adaptedModels = {
			formModel: adaptFormModelForCdmDefault(formModel),
			documentModel,
			validatorProvider
		};

		const wasPreProcessed = documentGraphDataHolder.slices.preProcessed ?? false;
		const kernelOptions = engineState ? options?.kernelOptionsProvider?.(engineState) : undefined;

		if (!wasPreProcessed) {
			const computed = preProcessDocument({
				document: updatedDocument,
				models: adaptedModels,
				isNewInstance: isDraftingDocRef(defaultDataHolder.descriptor.instance ?? ""),
				kernelOptions
			});
			updatedDocument = computed.document;
			computedMessages = computed.messages ?? EMPTY_MESSAGES;
			computedChanges = computed.changes;
			yield* put(RelationshipEngineActions.Commands.setPreProcessed({ activityId }));
		} else {
			const computed = computeDocument({
				document: updatedDocument,
				validatorProvider,
				kernelOptions
			});
			updatedDocument = computed.document;
			computedMessages = computed.messages ?? EMPTY_MESSAGES;
			computedChanges = computed.changes;
		}

		const isFullPass = !wasPreProcessed;
		const changeEntries = Object.values(computedChanges ?? {}).filter(
			(change): change is Change => change !== undefined
		);

		const resolvedEntries: [ValueChanged, DocumentSelectors.DocumentResult][] = [];

		for (const change of changeEntries) {
			if (!Change.isValueChanged(change)) {
				continue;
			}

			const docRefResult = yield* select(DocumentSelectors.docRef(activityId, change.path));

			if (docRefResult) {
				resolvedEntries.push([change, docRefResult]);
			}
		}

		const computedChangeEntries = toComputedChanges(resolvedEntries, updatedDocument, isFullPass, documentModel);

		if (computedChangeEntries.length === 1) {
			yield* put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId,
					change: computedChangeEntries[0]
				})
			);
		} else if (computedChangeEntries.length > 0) {
			yield* put(
				RelationshipEngineActions.Commands.addChangeLogs({
					activityId,
					changes: computedChangeEntries
				})
			);
		}

		const updatedMessages = updateMessages(inputMessages, computedChanges, computedMessages);

		if (!deepEqual(inputMessages, updatedMessages)) {
			yield* put(FormEngineCommands.setMessageState({ messages: updatedMessages }));
		}

		yield* put(RelationshipEngineActions.Events.scdmComputation.done({ params: { activityId }, result: {} }));
	} catch (error) {
		logger.error(`Error during SCDM computation for activity ${activityId}:`, error);
		yield* put(
			RelationshipEngineActions.Events.scdmComputation.failed({
				params: { activityId },
				error: error instanceof Error ? error : new Error(String(error))
			})
		);
	}
}

function updateMessages(originalMsgs: Messages, changes: ReadonlyObjectMap<Change>, newMsgs: Messages): Messages {
	const changedFields = Object.keys(changes ?? {});

	if (changedFields.length === 0 && Object.keys(newMsgs).length === 0) {
		return originalMsgs;
	}

	const filteredMsgs: Messages = Object.fromEntries(
		Object.entries(originalMsgs).filter(([key, entry]) => entry && !changedFields.includes(key)) as [
			string,
			EngineStore.Validation.Entry
		][]
	);

	return { ...filteredMsgs, ...newMsgs };
}

function adaptFormModelForCdmDefault(formModel: FormModel): FormModel {
	return {
		...formModel,
		content: {
			...formModel.content,
			openExistingDocumentPreProcessing: formModel.content.openExistingDocumentPreProcessing ?? "COMPUTATIONS"
		}
	};
}
