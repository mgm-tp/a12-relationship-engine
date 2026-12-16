// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineActions } from "../actions.js";
import { ModelSelectors } from "../selectors/model.js";
import type { Changelog } from "../state.js";

import * as clearRelationshipServerErrorsModule from "./helpers/clearRelationshipServerErrors.js";
import * as reloadAndPropagateModule from "./helpers/reloadAndPropagate.js";
import { linkLifecycleSaga } from "./linkLifecycleSaga.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const EXCLUDING_RELATIONSHIP = "ExcludingRel";
const LINK_ID = "link-1";

function makeLinkRef(relationshipModel: string = RELATIONSHIP_NAME): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel,
			entities: [
				{ role: "source", docRef: "src-1" },
				{ role: "target", docRef: "tgt-1" }
			]
		}
	};
}

function stateWithNoDataHolders(): object {
	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: {}, dataHolders: [] } } };
}

function makeSelectedItemsHolder(relationshipName: string): object {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "selected-1" },
		slices: {
			id: "selected-1",
			sourceEntity: { docRef: "src-1", role: "source" },
			formModelPath: null,
			uiConfiguration: { relationshipName, targetRole: "target", component: {} }
		}
	};
}

function stateWithDocumentGraphHolder(linkDocRef: string): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: {},
				dataHolders: [
					{
						descriptor: { type: "document_graph", feature: "relationship" },
						data: {
							documents: { byDocRef: {} },
							links: { byId: { [LINK_ID]: { linkDocRef } }, linkIdsByDocId: {} },
							changelogIndex: 0
						},
						slices: {}
					}
				]
			}
		}
	};
}

function stateWithSelectedItemsHolder(selectedItemsHolder: object): object {
	return {
		activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: {}, dataHolders: [selectedItemsHolder] } }
	};
}

function deletedChange(
	linkRef: Relationship.LinkRef,
	linkDocument?: object,
	linkDocRef?: string
): Changelog.LinkDeleted {
	return {
		kind: "linkDeleted",
		linkId: LINK_ID,
		linkRef,
		linkDocument,
		...(linkDocRef !== undefined ? { linkDocRef } : {})
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.linkLifecycleSaga.handleLinkAdded", () => {
	test("clears the relationship's previous server errors for the activity", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		const clearSpy = vi
			.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors")
			.mockImplementation(function* () {});

		const linkRef = makeLinkRef();

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithNoDataHolders())
			.dispatch(RelationshipEngineActions.Events.linkAdded({ activityId: ACTIVITY_ID, linkRef, docRef: "src-1" }))
			.silentRun();

		expect(clearSpy).toHaveBeenCalledWith(ACTIVITY_ID, RELATIONSHIP_NAME);
	});
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.linkLifecycleSaga.handleLinkDeleted", () => {
	test("clears the relationship's previous server errors for the activity", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		const clearSpy = vi
			.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors")
			.mockImplementation(function* () {});

		const linkRef = makeLinkRef();

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithNoDataHolders())
			.dispatch(RelationshipEngineActions.Events.linkDeleted({ activityId: ACTIVITY_ID, linkId: LINK_ID, linkRef }))
			.silentRun();

		expect(clearSpy).toHaveBeenCalledWith(ACTIVITY_ID, RELATIONSHIP_NAME);
	});

	test("forwards the payload's captured linkDocument into the Changelog.LinkDeleted entry", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		vi.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors").mockImplementation(function* () {});

		const linkRef = makeLinkRef();

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithNoDataHolders())
			.dispatch(
				RelationshipEngineActions.Events.linkDeleted({
					activityId: ACTIVITY_ID,
					linkId: LINK_ID,
					linkRef,
					linkDocument: { v: 1 }
				})
			)
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(linkRef, { v: 1 })
				})
			)
			.silentRun();
	});

	test("records undefined when the payload carries no linkDocument", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		const reloadSpy = vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		vi.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors").mockImplementation(function* () {});

		const linkRef = makeLinkRef();

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithNoDataHolders())
			.dispatch(RelationshipEngineActions.Events.linkDeleted({ activityId: ACTIVITY_ID, linkId: LINK_ID, linkRef }))
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(linkRef)
				})
			)
			.silentRun();

		expect(reloadSpy).toHaveBeenCalled();
	});

	test("captures the pre-deletion Document Graph linkDocRef onto the changelog entry", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		vi.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors").mockImplementation(function* () {});

		const linkRef = makeLinkRef();

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithDocumentGraphHolder("docRef/42"))
			.dispatch(
				RelationshipEngineActions.Events.linkDeleted({
					activityId: ACTIVITY_ID,
					linkId: LINK_ID,
					linkRef,
					linkDocument: { v: 1 }
				})
			)
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(linkRef, { v: 1 }, "docRef/42")
				})
			)
			.silentRun();
	});
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.linkLifecycleSaga.handleLinkAdded exclude mode gating", () => {
	test("skips reloading SelectedItemsDataHolders when the relationship is in exclude mode", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockImplementation(
			(_activityId, relationshipModel) => () => relationshipModel === EXCLUDING_RELATIONSHIP
		);
		const reloadSpy = vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		vi.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors").mockImplementation(function* () {});

		const selectedItemsHolder = makeSelectedItemsHolder(EXCLUDING_RELATIONSHIP);
		const linkRef = makeLinkRef(EXCLUDING_RELATIONSHIP);

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithSelectedItemsHolder(selectedItemsHolder))
			.dispatch(RelationshipEngineActions.Events.linkAdded({ activityId: ACTIVITY_ID, linkRef, docRef: "src-1" }))
			.silentRun();

		expect(reloadSpy).toHaveBeenCalledWith(ACTIVITY_ID, [], expect.anything());
	});

	test("reloads all affected SelectedItemsDataHolders when the relationship is not in exclude mode", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockImplementation(
			(_activityId, relationshipModel) => () => relationshipModel === EXCLUDING_RELATIONSHIP
		);
		const reloadSpy = vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});
		vi.spyOn(clearRelationshipServerErrorsModule, "clearRelationshipServerErrors").mockImplementation(function* () {});

		const selectedItemsHolder = makeSelectedItemsHolder(RELATIONSHIP_NAME);
		const linkRef = makeLinkRef(RELATIONSHIP_NAME);

		await expectSaga(linkLifecycleSaga)
			.withState(stateWithSelectedItemsHolder(selectedItemsHolder))
			.dispatch(RelationshipEngineActions.Events.linkAdded({ activityId: ACTIVITY_ID, linkRef, docRef: "src-1" }))
			.silentRun();

		expect(reloadSpy).toHaveBeenCalledWith(ACTIVITY_ID, [selectedItemsHolder], expect.anything());
	});
});
