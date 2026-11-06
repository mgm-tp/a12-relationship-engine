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

import { expectSaga } from "redux-saga-test-plan";
import { vi, test, describe, afterEach } from "vitest";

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
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const INSTANCE_ID = "dropdown-1";
const PERSISTED_DOC_REF = "persisted-target";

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

function deletedChange(linkRef: Relationship.LinkRef, linkDocument?: object): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId: linkRef.id, linkRef, linkDocument };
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
});
