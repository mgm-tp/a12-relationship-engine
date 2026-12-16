// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { put, call, select, type SagaGenerator } from "typed-redux-saga";

import type { Model as ModelAPI } from "@com.mgmtp.a12.base/base-model-api";
import {
	Model,
	type Activity,
	ModelSelectors,
	ActivityActions,
	LocaleSelectors,
	ActivitySelectors,
	type DataProvider,
	NEW_INSTANCE_IDENTIFIER
} from "@com.mgmtp.a12.client/client-core";
import { Dispatcher, type JsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipDataProviderSelectors } from "../../relationship/platform/relationshipDataProvider/selectors.js";
import { reportSaveFailure } from "../../relationship/platform/relationshipDataProvider/server/reportSaveFailure.js";
import { isUniqueConstraintViolation } from "../../relationship/platform/relationshipDataProvider/server/toUniqueConstraintError.js";
import type { RequestSelectorMap } from "../../server-connectors/request-selector-map.js";
import { assertObject } from "../../shared/assertion.js";
import { fromCdd, type DocumentGraphReferences } from "../cdd/core/adapter/fromCdd.js";
import type { DocumentWithMutationMetadata } from "../cdd/core/effectiveChanges/documentsWithMetaData.js";
import type { LinkWithMutationMetadataAndTime } from "../cdd/core/effectiveChanges/linksWithMetaData.js";
import type { EffectiveChangeList } from "../cdd/core/effectiveChanges/toEffectiveChanges.js";
import { isScdmDataHolder } from "../cdd/redux/dhReducersImpl.js";
import { CddActions, CddSelectors } from "../cdd/redux/index.js";
import { createInitialDgCl } from "../cddUtils/createInitialDgCl.js";

import type { Models, LoadType, CddDataHandler } from "./CddDataHandler.js";
import { convertMutations, type ModelTypeGuard } from "./convertMutations.js";
import { loadPath } from "./loadPath.js";
import { type PendingSave, reloadPersistedRoot } from "./reloadPersistedRoot.js";

/**
 * @internal
 *
 * Handles all load and save operations on standalone CDM activities.
 * I.e. activities that are based on a CDM and not a sub activity of another CDM
 * activity.
 */
export class StandaloneActivityHandler implements CddDataHandler {
	constructor(
		private readonly activity: Activity,
		private readonly modelsPromise: Promise<Models>,
		private readonly requestSelectorMap: RequestSelectorMap
	) {}

	*load(loadType: LoadType): SagaGenerator<void> {
		if ("create" === loadType) {
			yield* create(this.activity, yield* call(() => this.modelsPromise));
		} else {
			yield* load(this.activity, this.modelsPromise, this.requestSelectorMap);
		}
	}

	*save(config: DataProvider.SaveConfig): SagaGenerator<void> {
		yield* save(config, this.requestSelectorMap);
	}
}

/**
 * Creates a new cdd for the given activity by initializing a new DG and adding
 * a new & empty document to it.
 */
function* create(activity: Activity, models: Models): SagaGenerator<void> {
	const { documentModel, formModel } = models;
	const rootDocumentModelName = activity.descriptor.model;
	assertObject(rootDocumentModelName, "Cannot create from activity without a model");

	const modelGraph = yield* select(ModelSelectors.modelGraph());
	const modelsInScene = yield* select(ModelSelectors.allModelsInScene(activity.id));
	const documentModelsInScene = modelsInScene.filter(Model.isDocumentModel);

	const { documentGraph, changeLog } = yield* call(createInitialDgCl, {
		cdm: documentModel,
		formModel,
		rootDocumentModelName,
		documentModelsInScene,
		modelGraph,
		selectedLinkId: activity.descriptor.selectedLinkId
	});

	const rootDoc = NEW_INSTANCE_IDENTIFIER;

	yield* put(
		CddActions.merge({
			cdm: documentModel,
			path: "",
			documentGraph,
			changeLog,
			rootDoc,
			activityId: activity.id
		})
	);
}

/**
 * @internal
 *
 * (Re-)Loads all parts of the CDD that are denoted as missing by the pending
 * usages property of the CDD. For newly created CDM activities, the whole tree
 * of documents and links will be loaded.
 */
export function* load(
	activity: Activity,
	modelsPromise: Promise<Models>,
	requestSelectorMap: RequestSelectorMap
): SagaGenerator<void> {
	const missingPaths = yield* select(CddSelectors.missingPathSelector(activity.id));

	if (missingPaths.length === 0) {
		throw new Error(`Nothing to be loaded, since there is no missing path.`);
	}

	// wait for model loading to finish
	const { documentModel } = yield* call(() => modelsPromise);

	for (const missingPath of missingPaths) {
		yield* call(
			loadPath,
			activity.id,
			documentModel,
			missingPath,
			activity.descriptor.selectedLinkId,
			requestSelectorMap
		);
	}
}

function* save(config: DataProvider.SaveConfig, requestSelectorMap: RequestSelectorMap): SagaGenerator<void> {
	const { activityId, dataHolders, details } = config;
	const activity = yield* select(ActivitySelectors.activityById(activityId));
	assertObject(activity, "Cannot save without any activity that holds data.");

	const scdmDataHolder = dataHolders.find(isScdmDataHolder);
	assertObject(scdmDataHolder, "Cannot save without a data holder that contains the cdd.");
	const scdmData = scdmDataHolder.data;
	assertObject(scdmData);

	const effectiveChangeList = yield* select(CddSelectors.effectiveChanges(activityId));
	const pendingSave: PendingSave = {
		activityId,
		changeList: toCddChanges(effectiveChangeList, fromCdd(scdmData.cddState)),
		scdmData,
		selectedLinkId: scdmDataHolder.descriptor.selectedLinkId,
		details,
		relatedActivityId: scdmDataHolder.datasourceActivityId || activity.initiatingActivityId
	};
	yield* call(persistChanges, pendingSave, requestSelectorMap);
}

/**
 * @internal
 * note: only exported for testing
 *
 * based on the given change list and the content of the cdd (docRefs, linkIds)
 * keep
 * - all changes that remove a link or document
 * - all changes that refer to links or documents in the cdd
 */
export function toCddChanges(
	effectiveChangeList: EffectiveChangeList,
	cddReferences: DocumentGraphReferences
): EffectiveChangeList {
	const documents = effectiveChangeList.documents.filter(
		(doc) => isSubDocumentOfCdd(doc) || doc.mutation === "removed"
	);

	const links = effectiveChangeList.links.filter(
		(linkMutation) => isLinkInCdd(linkMutation) || linkMutation.mutationState === "removed"
	);

	return {
		documents,
		links
	};

	function isSubDocumentOfCdd(doc: DocumentWithMutationMetadata): unknown {
		return cddReferences.docRefs.some((docRef) => doc.document.docRef === docRef);
	}

	function isLinkInCdd(linkMutation: LinkWithMutationMetadataAndTime): unknown {
		return cddReferences.linkIds.some((linkId) => linkId === linkMutation.link.linkRef.id);
	}
}

function* persistChanges(pendingSave: PendingSave, requestSelectorMap: RequestSelectorMap): SagaGenerator<void> {
	const { activityId, changeList, details, relatedActivityId } = pendingSave;
	const { saving } = details;
	const state = yield* select();
	const modelGraph = yield* select(ModelSelectors.modelGraph());

	const modelProvider = <T extends ModelAPI = ModelAPI>(id: string, typeGuard: ModelTypeGuard<T>) => {
		return ModelSelectors.modelByName<T>(id, typeGuard)(state);
	};

	const linkDocumentModelProvider = (relationshipModelName: string) => {
		return RelationshipDataProviderSelectors.selectLinkDocumentModel(state, relationshipModelName);
	};

	const { language } = LocaleSelectors.locale()(state);
	let requests: ReturnType<typeof convertMutations> = [];
	let responses: JsonRpc2Response[];

	try {
		requests = convertMutations(
			changeList,
			modelGraph,
			modelProvider,
			linkDocumentModelProvider,
			activityId,
			state,
			requestSelectorMap
		);

		if (requests.length === 0) {
			yield* put(saving.done({}));

			return;
		}

		// Clearing unconditionally up front means whatever happens afterward — a fresh error or nothing
		// on success — is correct by construction, with no "did this persist" bookkeeping needed.
		const activityError = yield* select(ActivitySelectors.error(activityId));

		if (isUniqueConstraintViolation(activityError)) {
			yield* put(ActivityActions.clearError({ activityId }));
		}

		responses = yield* call(() => Dispatcher.rpc(language, requests));
	} catch (error) {
		yield* call(reportSaveFailure, activityId, error, requests, language, saving);

		return;
	}

	const reload = yield* call(reloadPersistedRoot, pendingSave, responses, requestSelectorMap);
	// The server has the changes, so the save is done even if the reload failed.
	yield* put(saving.done({ instance: reload.instance }));

	if (reload.reloadFailed) {
		yield* put(ActivityActions.error({ activityId, error: reload.error, operationType: "loading" }));
	}

	if (relatedActivityId) {
		yield* put(ActivityActions.reloadData({ activityId: relatedActivityId }));
	}
}
