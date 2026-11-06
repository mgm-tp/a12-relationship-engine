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

import { vi, test, expect, describe } from "vitest";

import type { ModelMap } from "@com.mgmtp.a12.client/client-core";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { OverviewModel } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { QueryModel } from "@com.mgmtp.a12.querymodel/querymodel-core";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import type { Changelog } from "../state.js";

import { onLinkRestoredMiddleware } from "./onLinkRestored.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const TARGET_DOC_REF = "tgt-1";
const LINK_ID = "link-1";
const INSTANCE_ID = "instance-1";
const OVERVIEW_MODEL_NAME = "SelectedItemsOverview";
const QUERY_MODEL_NAME = "SelectedItemsQuery";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
			entities: [
				{ role: SOURCE_ROLE, docRef: SOURCE_DOC_REF },
				{ role: TARGET_ROLE, docRef: TARGET_DOC_REF }
			]
		}
	};
}

function fakeOverviewModel(id: string, queryModelReference: string): OverviewModel {
	return {
		header: {
			id,
			modelType: "overview",
			modelVersion: "1",
			modelReferences: [{ modelType: "query", purpose: "query-model-for-overview", reference: queryModelReference }]
		},
		content: { configuration: { enableFilter: false }, columns: [], rowActionGroup: {} }
	};
}

function fakeQueryModel(id: string): QueryModel {
	return {
		header: { id, modelType: "query", modelVersion: "1" },
		content: {
			targetDocumentModel: "SomeDocumentModel",
			projectionName: "document",
			paging: { pageNumber: 0, pageSize: 20 },
			exclude: true
		}
	};
}

function stateWith(options: { changes: Changelog.Change[]; excludeMode: boolean }): object {
	const models: ModelMap = options.excludeMode
		? {
				[OVERVIEW_MODEL_NAME]: fakeOverviewModel(OVERVIEW_MODEL_NAME, QUERY_MODEL_NAME),
				[QUERY_MODEL_NAME]: fakeQueryModel(QUERY_MODEL_NAME)
			}
		: {};

	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "changelog", feature: "relationship" },
						data: { changes: options.changes, checkpoints: [] }
					},
					{
						descriptor: { type: "selected", feature: "relationship", instanceId: INSTANCE_ID },
						slices: {
							id: "selected-1",
							sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
							formModelPath: null,
							uiConfiguration: {
								relationshipName: RELATIONSHIP_NAME,
								targetRole: TARGET_ROLE,
								component: options.excludeMode ? { selectedItemsOverviewModel: OVERVIEW_MODEL_NAME } : {}
							}
						}
					}
				]
			}
		},
		models: {
			applicationModel: {},
			modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] },
			models
		}
	};
}

function restoreLinkAction(linkId?: string) {
	return RelationshipEngineActions.Events.onDraftingRowClicked({
		activityId: ACTIVITY_ID,
		documentId: TARGET_DOC_REF,
		linkId,
		dataHolderDescriptor: { type: "selected", feature: "relationship", instanceId: INSTANCE_ID },
		customEvent: RelationshipEngineEvents.RESTORE_LINK
	});
}

function deleted(linkDocument?: object): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId: LINK_ID, linkRef: makeLinkRef(), linkDocument };
}

function dispatchThroughMiddleware(state: object) {
	const dispatch = vi.fn();
	const store = { getState: () => state, dispatch };

	onLinkRestoredMiddleware(store as never)((a: unknown) => a)(restoreLinkAction(LINK_ID));

	return { dispatch };
}

// LinkDeleted no longer requires a prior LinkAdded — the deletion itself carries the document.
describe("com.mgmtp.a12.relationshipengine-core.store.middlewares.onLinkRestored — persisted-link capture", () => {
	test("excludeMode branch: persisted deletion restores the link edge with no document", () => {
		const { dispatch } = dispatchThroughMiddleware(stateWith({ changes: [deleted()], excludeMode: true }));

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({ activityId: ACTIVITY_ID, linkRef: makeLinkRef(), linkDocument: undefined })
			})
		);
	});

	test("byParticipants branch: persisted deletion restores the link edge with no document", () => {
		const { dispatch } = dispatchThroughMiddleware(stateWith({ changes: [deleted()], excludeMode: false }));

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({ activityId: ACTIVITY_ID, docRef: TARGET_DOC_REF, linkDocument: undefined })
			})
		);
	});

	// Headline capability: a persisted link's document, captured on its own LinkDeleted entry, is recovered.
	test("excludeMode branch: persisted deletion with a captured document restores it", () => {
		const { dispatch } = dispatchThroughMiddleware(stateWith({ changes: [deleted({ v: 9 })], excludeMode: true }));

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({ activityId: ACTIVITY_ID, linkRef: makeLinkRef(), linkDocument: { v: 9 } })
			})
		);
	});

	test("byParticipants branch: persisted deletion with a captured document restores it", () => {
		const { dispatch } = dispatchThroughMiddleware(stateWith({ changes: [deleted({ v: 9 })], excludeMode: false }));

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({ activityId: ACTIVITY_ID, docRef: TARGET_DOC_REF, linkDocument: { v: 9 } })
			})
		);
	});
});
