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

import { call, select, type SagaGenerator } from "typed-redux-saga";

import { LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import type { DataProvider } from "@com.mgmtp.a12.client/client-core";
import { type Activity, ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { Model, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import { convertThumbnailResponse } from "@com.mgmtp.a12.client/client-core/a12internal";
import { Dispatcher, type Query, type QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { ChangelogSelectors } from "../../../../store/index.js";
import { toCdd, ModelSelectors } from "../../../../store/index.js";
import type { RelationshipEngineActions } from "../../../../store/index.js";
import type { RelationshipEngineDataHolder } from "../../../../store/index.js";
import { DocumentGraph, type Changelog, isDraftingDocRef } from "../../../../store/index.js";
import { DocumentProcessors } from "../../documentProcessor.js";
import { RequestBuilder } from "../../requestBuilder.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";
import { toDocumentGraph } from "../../toDocumentGraph.js";
import { selectUiModelInstances } from "../utils.js";

import { buildNonCdmDocumentGraph } from "./buildNonCdmDocumentGraph.js";
import { createInitializedDocument } from "./createInitializedDocument.js";
import { resolveSeedFromParent } from "./resolveSeedFromParent.js";

type QueryRequest = ReturnType<typeof RequestBuilder.query>;
type ThumbnailResponse = Parameters<typeof convertThumbnailResponse>[0];
type DocumentGraphProjection = Parameters<typeof toDocumentGraph>[1];

/**
 * Result of a document load operation — updates to apply and thumbnails collected from the server.
 * @internal
 */
export interface DocumentLoadResult {
	readonly updates: RelationshipEngineActions.Commands.UpdatedDataHolder[];
	readonly thumbnails: Record<string, string>;
}

export function* loadDocumentGraph(
	params: DataProvider.ProvideDataConfig,
	defaultDataHolder: Activity.DataHolder,
	requestSelectorMap: RERequestSelectorMap = REDefaultRequestSelectorMap
): SagaGenerator<DocumentLoadResult> {
	const docRef = ensureDescriptorValue(
		defaultDataHolder.descriptor.instance,
		"Default data holder requires an instance docRef"
	);
	const cdmName = (yield* select(ModelSelectors.rootDocumentModel(params.activityId)))?.documentModel.header.id;

	if (!cdmName) {
		throw new Error(`Default data holder does not have a CDM descriptor.`);
	}

	const initializedChangelog = yield* select(ChangelogSelectors.changelog(params.activityId));

	const seed = yield* resolveSeedFromParent({
		activityId: params.activityId,
		targetDocRef: docRef,
		cdmName,
		duplicateLinkId: defaultDataHolder.descriptor.selectedLinkId
	});

	if (seed?.documentGraph) {
		const cdmModel = yield* select(ClientModelSelectors.modelByName(cdmName, Model.isDocumentModel));

		if (!cdmModel) {
			throw new Error(`CDM model ${cdmName} not found.`);
		}

		const documentGraph = seed.documentGraph;

		return {
			updates: [
				createDefaultDataHolderUpdate(defaultDataHolder, toCdd(documentGraph, docRef, cdmModel.content.modelRoot)),
				createDocumentGraphDataHolder(cdmName, documentGraph),
				createChangelogDataHolder(initializedChangelog?.changes, seed.changes)
			],
			thumbnails: {}
		};
	}

	if (isDraftingDocRef(docRef)) {
		const cdmModel = yield* select(ClientModelSelectors.modelByName(cdmName, Model.isDocumentModel));

		if (!cdmModel) {
			throw new Error(`CDM model ${cdmName} not found.`);
		}

		const activityRootModel = yield* select(
			ActivitySelectors.activityPropById(params.activityId, (activity) => activity?.descriptor.model)
		);
		const rootDocumentModelName = activityRootModel ?? defaultDataHolder.descriptor.model;

		if (!rootDocumentModelName) {
			throw new Error(`Root document model not found for activity ${params.activityId}.`);
		}

		const initializedDoc = yield* createInitializedDocument({
			activityId: params.activityId,
			docRef,
			targetModelId: rootDocumentModelName
		});
		const documentGraph = createEmptyDocumentGraph(cdmName, rootDocumentModelName, docRef, initializedDoc);

		return {
			updates: [
				createDefaultDataHolderUpdate(defaultDataHolder, toCdd(documentGraph, docRef, cdmModel.content.modelRoot)),
				createDocumentGraphDataHolder(cdmName, documentGraph),
				// A seeded changelog can exist even without a seeded document-graph slice (see
				// resolveSeedFromParent's `!parentDocumentGraph` early return) — seed.changes must
				// still be merged here, or the parent-inherited link tracking is silently dropped.
				...(seed ? [createChangelogDataHolder(initializedChangelog?.changes, seed.changes)] : [])
			],
			thumbnails: {}
		};
	}

	const request = yield* select(
		requestSelectorMap.queryDocumentGraph({
			activityId: params.activityId,
			id: "document",
			targetDocumentModel: cdmName,
			paging: { pageNumber: 0, pageSize: 1 },
			constraint: { operator: "exact_match", field: "/__meta/docRef", value: docRef }
		})
	);
	const { documentResponse, thumbnailResponse } = yield* fetchDocumentArtifacts(request);
	const cdmModel = yield* select(ClientModelSelectors.modelByName(cdmName, Model.isDocumentModel));

	if (!cdmModel) {
		throw new Error(`CDM model ${cdmName} not found.`);
	}

	const documentGraph = yield* resolveDocumentGraph({
		activityId: params.activityId,
		cdmName,
		documentResponse: documentResponse as DocumentGraphProjection
	});

	return {
		updates: [
			createDefaultDataHolderUpdate(defaultDataHolder, toCdd(documentGraph, docRef, cdmModel.content.modelRoot)),
			createDocumentGraphDataHolder(cdmName, documentGraph),
			...(seed ? [createChangelogDataHolder(initializedChangelog?.changes, seed.changes)] : [])
		],
		thumbnails: convertThumbnailResponse(thumbnailResponse)
	};
}

export function* loadNonCdmDocumentGraph(
	params: DataProvider.ProvideDataConfig,
	defaultDataHolder: Activity.DataHolder,
	requestSelectorMap: RERequestSelectorMap = REDefaultRequestSelectorMap
): SagaGenerator<DocumentLoadResult> {
	const docRef = ensureDescriptorValue(
		defaultDataHolder.descriptor.instance,
		"Default data holder requires an instance docRef"
	);
	const modelName = ensureDescriptorValue(
		defaultDataHolder.descriptor.model,
		"Default data holder requires a model name"
	);
	const documentModel = yield* select(ClientModelSelectors.modelByName(modelName, Model.isDocumentModel));

	if (!documentModel) {
		throw new Error(`Document model ${modelName} not found.`);
	}

	const initializedChangelog = yield* select(ChangelogSelectors.changelog(params.activityId));

	const seed = yield* resolveSeedFromParent({
		activityId: params.activityId,
		targetDocRef: docRef,
		duplicateLinkId: defaultDataHolder.descriptor.selectedLinkId
	});

	if (seed?.documentGraph) {
		const seededEntry = seed.documentGraph.documents.byDocRef[docRef];
		const seededDoc = seededEntry?.loadingState === "loaded" ? seededEntry.document : {};

		return {
			updates: [
				createDefaultDataHolderUpdate(defaultDataHolder, { ...seededDoc, id: docRef, modelId: modelName }),
				createDocumentGraphDataHolder(undefined, seed.documentGraph),
				createChangelogDataHolder(initializedChangelog?.changes, seed.changes)
			],
			thumbnails: {}
		};
	}

	if (isDraftingDocRef(docRef)) {
		const initializedDoc = yield* createInitializedDocument({
			activityId: params.activityId,
			docRef,
			targetModelId: modelName
		});

		return {
			updates: [
				createDefaultDataHolderUpdate(defaultDataHolder, {
					...DocumentProcessors.postLoad(initializedDoc, documentModel),
					id: docRef,
					modelId: modelName
				}),
				createDocumentGraphDataHolder(undefined, {
					documents: {
						byDocRef: {
							[docRef]: { docRef, document: initializedDoc, documentModelName: modelName, loadingState: "loaded" }
						}
					},
					links: { byId: {}, linkIdsByDocId: {} },
					changelogIndex: 0
				}),
				// See loadDocumentGraph's equivalent guard above (and resolveSeedFromParent).
				...(seed ? [createChangelogDataHolder(initializedChangelog?.changes, seed.changes)] : [])
			],
			thumbnails: {}
		};
	}

	const { language } = yield* select(LocaleSelectors.locale());
	const uiModelInstances = yield* call(selectUiModelInstances, params.activityId);

	const links: Query.QueryLink[] = uiModelInstances.map((uiRelModel) =>
		buildQueryLinkWithDirectionConstraint(uiRelModel, docRef, params.activityId)
	);

	const request = yield* select(
		requestSelectorMap.queryDocument({
			activityId: params.activityId,
			id: "document",
			targetDocumentModel: modelName,
			constraint: { operator: "exact_match", field: "/__meta/docRef", value: docRef },
			links
		})
	);
	const [documentResponse, thumbnailResponse] = yield* call(() =>
		Dispatcher.rpc(language, [request, RequestBuilder.loadAllThumbnailURLs()])
	);
	const linkResponse = documentResponse as QueryJsonRpc2Response;
	const rootEntries = linkResponse.result?.entries as QueryJsonRpc2Response.DocumentEntry[] | undefined;
	const rootEntry = rootEntries?.[0];

	if (!rootEntry) {
		throw new Error(`No document found for docRef ${docRef} and model ${modelName}`);
	}

	const documentGraph = yield* call(buildNonCdmDocumentGraph, docRef, rootEntry.document, modelName, [linkResponse]);

	return {
		updates: [
			createDefaultDataHolderUpdate(defaultDataHolder, {
				...DocumentProcessors.postLoad(rootEntry.document, documentModel),
				id: docRef,
				modelId: modelName
			}),
			createDocumentGraphDataHolder(undefined, documentGraph),
			...(seed ? [createChangelogDataHolder(initializedChangelog?.changes, seed.changes)] : [])
		],
		thumbnails: convertThumbnailResponse(thumbnailResponse as ThumbnailResponse)
	};
}

function ensureDescriptorValue<T>(value: T | undefined, message: string): T {
	if (value === undefined || value === null || value === "") {
		throw new Error(message);
	}

	return value;
}

function* fetchDocumentArtifacts(request: QueryRequest): SagaGenerator<{
	documentResponse: unknown;
	thumbnailResponse: ThumbnailResponse;
}> {
	const { language } = yield* select(LocaleSelectors.locale());
	const [documentResponse, thumbnailResponse] = yield* call(() =>
		Dispatcher.rpc(language, [request, RequestBuilder.loadAllThumbnailURLs()])
	);

	return { documentResponse, thumbnailResponse: thumbnailResponse as ThumbnailResponse };
}

function createEmptyDocumentGraph(
	cdmName: string,
	rootDocumentModelName: string,
	rootDocRef: string,
	rootDocument: object
): DocumentGraph {
	return {
		documents: {
			byDocRef: {
				[DocumentGraph.ROOT_DOC_REF]: {
					docRef: DocumentGraph.ROOT_DOC_REF,
					document: {},
					documentModelName: cdmName,
					loadingState: "loaded"
				},
				[rootDocRef]: {
					docRef: rootDocRef,
					document: rootDocument,
					documentModelName: rootDocumentModelName,
					loadingState: "loaded"
				}
			}
		},
		links: { byId: {}, linkIdsByDocId: {} },
		changelogIndex: 0
	};
}

function createDefaultDataHolderUpdate(
	dataHolder: Activity.DataHolder,
	loadedDocument: object
): RelationshipEngineActions.Commands.UpdatedDataHolder {
	return {
		...dataHolder,
		data: { document: loadedDocument }
	};
}

function createDocumentGraphDataHolder(
	cdmName: string | undefined,
	documentGraph: DocumentGraph
): RelationshipEngineActions.Commands.UpdatedDataHolder {
	return {
		descriptor: { type: "document_graph", feature: "relationship" },
		loadingState: "loaded",
		data: documentGraph,
		slices: {
			cdmName,
			preProcessed: false
		} satisfies RelationshipEngineDataHolder.DocumentGraphDataHolder.Slices
	};
}

function createChangelogDataHolder(
	initializedChanges: Changelog.Change[] | undefined,
	newChanges: Changelog.Change[]
): RelationshipEngineActions.Commands.UpdatedDataHolder {
	return {
		descriptor: { type: "changelog", feature: "relationship" },
		data: { changes: [...(initializedChanges ?? []), ...newChanges], checkpoints: [] }
	};
}

function* resolveDocumentGraph(params: {
	activityId: string;
	cdmName: string;
	documentResponse: DocumentGraphProjection;
}): SagaGenerator<DocumentGraph> {
	const { cdmName, documentResponse } = params;

	return yield* toDocumentGraph(cdmName, documentResponse);
}

function buildQueryLinkWithDirectionConstraint(
	uiRelModel: RelationshipEngineActions.Commands.UiModelInstance,
	docRef: string,
	activityId: string
): Query.QueryLink {
	const { relationshipName, targetRole } = uiRelModel.configuration;
	const relationshipModel = uiRelModel.relationshipModel;
	const sourceRole = relationshipModel?.content.entityCharacteristics.find((ec) => ec.role !== targetRole)?.role;

	if (!sourceRole) {
		throw new Error(
			`"sourceRole" could not be derived for activity "${activityId}", relationship "${relationshipName}".`
		);
	}

	return {
		relationshipModel: relationshipName,
		targetRole,
		maxDepth: 1,
		constraint: {
			operator: "has",
			relationshipModel: relationshipName,
			targetRole: sourceRole,
			constraint: {
				operator: "exact_match",
				field: "/__meta/docRef",
				value: docRef
			},
			maxDepth: 1
		}
	};
}
