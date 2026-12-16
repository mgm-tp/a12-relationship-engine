// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe } from "vitest";

import type { ModelGraph, Relationship, RelationshipModel } from "@com.mgmtp.a12.dataservices/dataservices-access";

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

function buildRelationshipModel(duplicatesAllowed: boolean): RelationshipModel {
	return {
		header: { id: RELATIONSHIP_NAME, modelType: "relationship", modelVersion: "1" },
		content: { duplicatesAllowed, entityCharacteristics: [] }
	};
}

function stateWith(options: { changes: Changelog.Change[]; excludeMode: boolean }): object {
	const modelGraph: ModelGraph = {
		documentModels: [],
		composeDocumentModels: [],
		relationshipModels: [buildRelationshipModel(options.excludeMode)]
	};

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
							uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE, component: {} }
						}
					}
				]
			}
		},
		models: { applicationModel: {}, modelGraph, models: {} }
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
