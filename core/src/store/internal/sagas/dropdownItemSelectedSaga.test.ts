// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineActions } from "../actions.js";
import { ChangelogSelectors } from "../selectors/changelog.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";
import type { Changelog } from "../state.js";

import { dropdownItemSelectedSaga } from "./dropdownItemSelectedSaga.js";
import * as reloadAndPropagateModule from "./helpers/reloadAndPropagate.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const EXCLUDING_RELATIONSHIP = "ExcludingRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const INSTANCE_ID = "dropdown-1";
const PERSISTED_DOC_REF = "persisted-target";
const NEW_TARGET_DOC_REF = "new-target";

function makeLinkRef(targetDocRef: string, linkId: string): Relationship.LinkRef {
	return {
		id: linkId,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
			entities: [
				{ role: SOURCE_ROLE, docRef: SOURCE_DOC_REF },
				{ role: TARGET_ROLE, docRef: targetDocRef }
			]
		}
	};
}

function stateWithDropdownHolder(): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "dropdown_selection", feature: "relationship", instanceId: INSTANCE_ID },
						data: { selectedItem: { docRef: PERSISTED_DOC_REF }, availableItems: [] },
						slices: {
							id: "dropdown-slice",
							sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
							uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole: TARGET_ROLE, component: {} }
						}
					}
				]
			}
		}
	};
}

function deletedChange(
	linkRef: Relationship.LinkRef,
	linkDocument?: object,
	linkDocRef?: string
): Changelog.LinkDeleted {
	return {
		kind: "linkDeleted",
		linkId: linkRef.id,
		linkRef,
		linkDocument,
		...(linkDocRef !== undefined ? { linkDocRef } : {})
	};
}

function withDocumentGraphHolder(state: object, linkId: string, linkDocRef: string): object {
	const activity = (state as { activities: Record<string, { dataHolders: unknown[] }> }).activities[ACTIVITY_ID];

	return {
		activities: {
			[ACTIVITY_ID]: {
				...activity,
				dataHolders: [
					...activity.dataHolders,
					{
						descriptor: { type: "document_graph", feature: "relationship" },
						data: {
							documents: { byDocRef: {} },
							links: { byId: { [linkId]: { linkDocRef } }, linkIdsByDocId: {} },
							changelogIndex: 0
						},
						slices: {}
					}
				]
			}
		}
	};
}

function makeSelectedItemsHolder(relationshipName: string): object {
	return {
		descriptor: { type: "selected", feature: "relationship", instanceId: "selected-1" },
		slices: {
			id: "selected-1",
			sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
			formModelPath: null,
			uiConfiguration: { relationshipName, targetRole: TARGET_ROLE, component: {} }
		}
	};
}

function makeDropdownHolder(relationshipName: string): object {
	return {
		descriptor: { type: "dropdown_selection", feature: "relationship", instanceId: INSTANCE_ID },
		data: {
			selectedItem: undefined,
			availableItems: [{ docRef: NEW_TARGET_DOC_REF, document: { v: 1 }, documentModelName: "TargetModel" }]
		},
		slices: {
			id: "dropdown-slice",
			sourceEntity: { docRef: SOURCE_DOC_REF, role: SOURCE_ROLE },
			uiConfiguration: { relationshipName, targetRole: TARGET_ROLE, component: {} }
		}
	};
}

function linkAddedChangeFrom(allEffects: unknown[]): Changelog.LinkAdded {
	const addChangeLogPut = allEffects.find(
		(effect): effect is { payload: { action: ReturnType<typeof RelationshipEngineActions.Commands.addChangeLog> } } =>
			RelationshipEngineActions.Commands.addChangeLog.match(
				(effect as { payload?: { action?: unknown } }).payload?.action
			)
	);

	const change = addChangeLogPut?.payload.action.payload.change;

	if (!change || !isLinkAdded(change)) {
		throw new Error("Expected a linkAdded changelog entry to have been put");
	}

	return change;
}

function isLinkAdded(change: Changelog.Change): change is Changelog.LinkAdded {
	return change.kind === "linkAdded";
}

function stateWithDropdownAndSelectedItemsHolders(dropdownHolder: object, selectedItemsHolder: object): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [dropdownHolder, selectedItemsHolder]
			}
		}
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.dropdownItemSelectedSaga.deleteLinkByDocRef", () => {
	test("captures the resolved linkDocument when clearing a persisted selection", async () => {
		vi.spyOn(ModelSelectors, "linkFormModelByName").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef(PERSISTED_DOC_REF, "link-persisted"),
			{ v: 1 }
		]);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});

		await expectSaga(dropdownItemSelectedSaga)
			.withState(stateWithDropdownHolder())
			.dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					selectedDocRef: undefined
				})
			)
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef(PERSISTED_DOC_REF, "link-persisted"), { v: 1 })
				})
			)
			.silentRun();
	});

	test("forwards undefined linkDocument when the resolved link has no document", async () => {
		vi.spyOn(ModelSelectors, "linkFormModelByName").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef(PERSISTED_DOC_REF, "link-persisted"),
			undefined
		]);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});

		await expectSaga(dropdownItemSelectedSaga)
			.withState(stateWithDropdownHolder())
			.dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					selectedDocRef: undefined
				})
			)
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef(PERSISTED_DOC_REF, "link-persisted"))
				})
			)
			.silentRun();
	});

	test("captures the pre-deletion Document Graph linkDocRef onto the changelog entry", async () => {
		vi.spyOn(ModelSelectors, "linkFormModelByName").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef(PERSISTED_DOC_REF, "link-persisted"),
			{ v: 1 }
		]);
		vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});

		await expectSaga(dropdownItemSelectedSaga)
			.withState(withDocumentGraphHolder(stateWithDropdownHolder(), "link-persisted", "docRef/42"))
			.dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					selectedDocRef: undefined
				})
			)
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef(PERSISTED_DOC_REF, "link-persisted"), { v: 1 }, "docRef/42")
				})
			)
			.silentRun();
	});
});

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.dropdownItemSelectedSaga.handleDropdownItemSelected new selection exclude mode gating", () => {
	test("in exclude mode, skips reloading SelectedItemsDataHolders and carries the drafting targetDocument", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockImplementation(
			(_activityId, relationshipModel) => () => relationshipModel === EXCLUDING_RELATIONSHIP
		);
		vi.spyOn(ModelSelectors, "linkFormModelByName").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "groupPath").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		const reloadSpy = vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});

		const dropdownHolder = makeDropdownHolder(EXCLUDING_RELATIONSHIP);
		const selectedItemsHolder = makeSelectedItemsHolder(EXCLUDING_RELATIONSHIP);

		const result = await expectSaga(dropdownItemSelectedSaga)
			.withState(stateWithDropdownAndSelectedItemsHolders(dropdownHolder, selectedItemsHolder))
			.dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					selectedDocRef: NEW_TARGET_DOC_REF
				})
			)
			.silentRun();

		expect(linkAddedChangeFrom(result.allEffects)).toEqual(
			expect.objectContaining({ targetDocument: { v: 1 }, targetDocumentModelName: "TargetModel" })
		);
		expect(reloadSpy).toHaveBeenCalledWith(ACTIVITY_ID, [], expect.anything());
	});

	test("not in exclude mode, reloads all affected SelectedItemsDataHolders and carries no targetDocument", async () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockImplementation(
			(_activityId, relationshipModel) => () => relationshipModel === EXCLUDING_RELATIONSHIP
		);
		vi.spyOn(ModelSelectors, "linkFormModelByName").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "groupPath").mockReturnValue(() => undefined);
		vi.spyOn(ModelSelectors, "relationshipModel").mockReturnValue(() => undefined);
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		const reloadSpy = vi.spyOn(reloadAndPropagateModule, "reloadAndPropagate").mockImplementation(function* () {});

		const dropdownHolder = makeDropdownHolder(RELATIONSHIP_NAME);
		const selectedItemsHolder = makeSelectedItemsHolder(RELATIONSHIP_NAME);

		const result = await expectSaga(dropdownItemSelectedSaga)
			.withState(stateWithDropdownAndSelectedItemsHolders(dropdownHolder, selectedItemsHolder))
			.dispatch(
				RelationshipEngineActions.Events.dropdownItemSelected({
					activityId: ACTIVITY_ID,
					instanceId: INSTANCE_ID,
					selectedDocRef: NEW_TARGET_DOC_REF
				})
			)
			.silentRun();

		const linkAddedChange = linkAddedChangeFrom(result.allEffects);

		expect(linkAddedChange.targetDocument).toBeUndefined();
		expect(linkAddedChange.targetDocumentModelName).toBeUndefined();
		expect(reloadSpy).toHaveBeenCalledWith(ACTIVITY_ID, [selectedItemsHolder], expect.anything());
	});
});
