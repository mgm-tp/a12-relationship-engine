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

import { put, select, type SagaGenerator } from "typed-redux-saga";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";
import type { DocumentSpec, QueryJsonRpc2Response } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";
import type { QueryExecutionPlan } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { DocumentGraph } from "../../../../store/index.js";
import {
	type RelationshipEngineActions,
	RelationshipEngineActions as Actions,
	Changelog,
	ChangelogSelectors,
	DocumentGraphSelectors,
	ModelSelectors,
	ParentLinkDescriptor,
	RelationshipEngineDataHolder
} from "../../../../store/index.js";
import {
	type RequestSelectorMapNG as RERequestSelectorMap,
	DefaultRequestSelectorMapNG as REDefaultRequestSelectorMap
} from "../../requestSelectorMap.js";
import { documentsByRef, buildModelProvider, convertToDocumentGraphLinkList } from "../../toDocumentGraph.js";
import type { DataProviderHandler } from "../types.js";

import { buildGroupPathRequest, fetchGroupPathProjections, type GroupPathRequestSpec } from "./groupPathRequest.js";
import { resolveParticipantDocumentModelName } from "./resolveParticipantDocumentModelName.js";
import { resolveSubtreeTarget } from "./resolveSubtreeTarget.js";

/** Extra payload passed via `ActivityActions.loadData` to trigger subtree batch fetching. @internal */
export interface LoadSubDocumentGraphPayload {
	readonly subtreeFetches: ReadonlyArray<Actions.Commands.LoadSubDocumentGraphs.Subtree>;
}

/** @internal */
export function isLoadSubDocumentGraphPayload(details: unknown): details is LoadSubDocumentGraphPayload {
	return (
		typeof details === "object" &&
		details !== null &&
		"subtreeFetches" in details &&
		Array.isArray((details as LoadSubDocumentGraphPayload).subtreeFetches)
	);
}

/** Fetches subtree projections (CDM or flat) in one batched RPC and plans the inherited parent-link backfill as a Phase-3 participant. @internal */
export class LoadSubDocumentGraphHandler implements DataProviderHandler {
	readonly name = "LoadSubDocumentGraphHandler";
	private readonly requestSelectorMap: RERequestSelectorMap;

	constructor(requestSelectorMap?: RERequestSelectorMap) {
		this.requestSelectorMap = requestSelectorMap ?? REDefaultRequestSelectorMap;
	}

	canHandle(dataHolders: Activity.DataHolder[]): DataProviderHandler.CanHandleResult {
		const handled: Activity.DataHolder[] = [];
		const remaining: Activity.DataHolder[] = [];

		for (const dataHolder of dataHolders) {
			if (RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance(dataHolder)) {
				handled.push(dataHolder);
			} else {
				remaining.push(dataHolder);
			}
		}

		return { handled, remaining };
	}

	*handle(params: DataProvider.LoadConfig): SagaGenerator<RelationshipEngineActions.Commands.UpdatedDataHolder[]> {
		if (!isLoadSubDocumentGraphPayload(params.details) || params.details.subtreeFetches.length === 0) {
			return [];
		}

		const { subtreeFetches: subtrees } = params.details;

		try {
			const modelGraph = yield* select(ClientModelSelectors.modelGraph());

			const specs: GroupPathRequestSpec[] = subtrees.map((spec) => {
				const { targetDocumentModel, isCdm } = resolveSubtreeTarget(modelGraph, spec.targetDocumentModel);

				return {
					activityId: params.activityId,
					id: `subtree-${spec.relationshipName}`,
					targetDocumentModel,
					isCdm,
					docRef: spec.docRef,
					groupPath: spec.groupPath
				};
			});

			const projections = yield* fetchGroupPathProjections(specs, this.requestSelectorMap);
			const modelProvider = yield* buildModelProvider();

			const results: Actions.Commands.LoadSubDocumentGraphs.SubtreeResult[] = subtrees.map((spec, idx) => {
				const projection = projections[idx];
				const fragment = resolveFragment(spec.relationshipName, projection, modelProvider);

				return { relationshipName: spec.relationshipName, projection, fragment };
			});

			yield* put(
				Actions.Commands.loadSubDocumentGraphs.done({
					params: { activityId: params.activityId, subtrees },
					result: { subtrees: results }
				})
			);
		} catch (e) {
			const error = e instanceof Error ? e : new Error("Unknown error during subtree batch fetch");
			yield* put(
				Actions.Commands.loadSubDocumentGraphs.failed({
					params: { activityId: params.activityId, subtrees },
					error
				})
			);
		}

		return [];
	}

	/** Backfills the inherited parent link's target so exclude-mode `draftingLinks` can render its Selected-Items row. */
	*planFor(params: DataProvider.LoadConfig): SagaGenerator<QueryExecutionPlan[]> {
		try {
			const { activityId } = params;
			const descriptor = yield* select(ActivitySelectors.activityPropById(activityId, (a) => a?.descriptor));

			if (!descriptor || !ParentLinkDescriptor.isAssignableFrom(descriptor)) {
				return [];
			}

			const changelogEntry = yield* select(ChangelogSelectors.changelog(activityId));

			if (!findInheritedParentLink(descriptor, changelogEntry?.changes ?? [])) {
				return [];
			}

			// Store-backed, post-Phase-1 read: `dataHolder.data` here would be stale pre-Phase-1 data.
			const graph = yield* select(DocumentGraphSelectors.documentGraph(activityId));

			if (graph?.documents.byDocRef[descriptor.parentInstance]?.loadingState === "loaded") {
				return [];
			}

			const excludeMode = yield* select(ModelSelectors.isExcludeMode(activityId, descriptor.parentRelationshipName));

			if (!excludeMode) {
				return [];
			}

			const modelGraph = yield* select(ClientModelSelectors.modelGraph());
			const participantDocumentModel = resolveParticipantDocumentModelName(
				descriptor.parentRelationshipName,
				modelGraph,
				descriptor.parentRelationshipRole
			);

			if (!participantDocumentModel) {
				return [];
			}

			// canHandle pre-filters to the claimed DocumentGraphDataHolder(s), so a match is guaranteed.
			const documentGraphDataHolder = params.dataHolders?.find(
				RelationshipEngineDataHolder.DocumentGraphDataHolder.isInstance
			)!;

			const { targetDocumentModel, isCdm } = resolveSubtreeTarget(modelGraph, participantDocumentModel);
			const relationshipName = descriptor.parentRelationshipName;
			const docRef = descriptor.parentInstance;
			const spec: GroupPathRequestSpec = {
				activityId,
				id: `subtree-${relationshipName}`,
				targetDocumentModel,
				isCdm,
				docRef,
				groupPath: undefined
			};
			const request = yield* buildGroupPathRequest(spec, this.requestSelectorMap);

			const plan: QueryExecutionPlan = {
				id: `subtree-${relationshipName}`,
				// Disarms execute-plan.js's `data !== undefined` fallback so a stale pre-Phase-1 graph is never pushed on RPC failure.
				dataHolder: { ...documentGraphDataHolder, data: undefined },
				requests: [request],
				applyResponse: function* applyInheritedParentLinkResponse(
					responses
				): SagaGenerator<RelationshipEngineActions.Commands.UpdatedDataHolder[]> {
					const subtrees: RelationshipEngineActions.Commands.LoadSubDocumentGraphs.Subtree[] = [
						{ relationshipName, docRef, targetDocumentModel, groupPath: undefined }
					];

					try {
						const projection = responses[0] as QueryJsonRpc2Response.DocumentGraphProjection;
						const modelProvider = yield* buildModelProvider();
						const fragment = resolveFragment(relationshipName, projection, modelProvider);

						yield* put(
							Actions.Commands.loadSubDocumentGraphs.done({
								params: { activityId, subtrees, preserveLoadingState: true },
								result: { subtrees: [{ relationshipName, projection, fragment }] }
							})
						);
					} catch (e) {
						const error = e instanceof Error ? e : new Error("Unknown error during inherited parent link fetch");
						yield* put(
							Actions.Commands.loadSubDocumentGraphs.failed({
								params: { activityId, subtrees, preserveLoadingState: true },
								error
							})
						);
					}

					return [];
				}
			};

			return [plan];
		} catch {
			return [];
		}
	}
}

/** Matches the single inherited `linkAdded` entry injected by `initDataHolders.ts`, snapshot present or not. @internal */
export function findInheritedParentLink(
	descriptor: ParentLinkDescriptor,
	changes: readonly Changelog.Change[]
): Changelog.LinkAdded | undefined {
	return changes.find(function matchesInheritedParentLink(change): change is Changelog.LinkAdded {
		if (!Changelog.LinkAdded.isInstance(change) || !change.inherited) {
			return false;
		}

		const { linkDescriptor } = change.linkRef;

		return (
			linkDescriptor.relationshipModel === descriptor.parentRelationshipName &&
			linkDescriptor.entities.some(
				(entity) => entity.docRef === descriptor.parentInstance && entity.role === descriptor.parentRelationshipRole
			)
		);
	});
}

function resolveFragment(
	relationshipModelName: string,
	projection: QueryJsonRpc2Response.DocumentGraphProjection,
	modelProvider: (id: string) => DocumentModel | undefined
): Changelog.SubDocumentGraphAdded {
	const docSpecs: DocumentSpec[] = [];
	const rawLinks = (projection.result.links as QueryJsonRpc2Response.Link[] | undefined) ?? [];

	for (const link of rawLinks) {
		if (link.document && link.docRef && link.documentModelName) {
			docSpecs.push({ document: link.document, docRef: link.docRef, documentModelName: link.documentModelName });
		}
	}

	// @ts-expect-error DocumentEntry can not be undefined
	docSpecs.push(...projection.result.entries);

	const documents: Record<string, DocumentGraph.Document> = documentsByRef(undefined, docSpecs, modelProvider);
	const links: DocumentGraph.Link[] = convertToDocumentGraphLinkList(rawLinks);

	return { kind: "subDocumentGraphAdded", relationshipModelName, documents, links };
}
