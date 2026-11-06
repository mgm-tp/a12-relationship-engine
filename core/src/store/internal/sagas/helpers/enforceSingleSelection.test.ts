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
import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineActions } from "../../actions.js";
import { ChangelogSelectors } from "../../selectors/changelog.js";
import { LinkSelectors } from "../../selectors/link.js";
import type { Changelog } from "../../state.js";

import { enforceSingleSelection } from "./enforceSingleSelection.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const SOURCE_ROLE = "source";
const TARGET_ROLE = "target";
const SOURCE_DOC_REF = "src-1";
const INSTANCE_ID = "dropdown-1";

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

const CHILD_ROLE = "child";
const PARENT_ROLE = "parent";

function makeSelfReferencingLinkRef(parentDocRef: string, childDocRef: string, linkId: string): Relationship.LinkRef {
	const entities = [
		{ role: PARENT_ROLE, docRef: parentDocRef },
		{ role: CHILD_ROLE, docRef: childDocRef }
	];

	return { id: linkId, linkDescriptor: { relationshipModel: RELATIONSHIP_NAME, entities } };
}

function stateWithDropdownHolder(
	persistedDocRef: string | undefined,
	sourceRole: string = SOURCE_ROLE,
	targetRole: string = TARGET_ROLE
): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
					{
						descriptor: { type: "dropdown_selection", feature: "relationship", instanceId: INSTANCE_ID },
						data: { selectedItem: persistedDocRef ? { docRef: persistedDocRef } : undefined, availableItems: [] },
						slices: {
							id: "dropdown-slice",
							sourceEntity: { docRef: SOURCE_DOC_REF, role: sourceRole },
							uiConfiguration: { relationshipName: RELATIONSHIP_NAME, targetRole, component: {} }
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

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.helpers.enforceSingleSelection", () => {
	test("captures the resolved linkDocument when deleting a superseded pending addition", async () => {
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => ["other-target"]);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef("other-target", "link-other"),
			{ v: 1 }
		]);

		const justAddedLinkRef = makeLinkRef("just-added", "link-just-added");

		await expectSaga(enforceSingleSelection, ACTIVITY_ID, justAddedLinkRef)
			.withState(stateWithDropdownHolder(undefined))
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef("other-target", "link-other"), { v: 1 })
				})
			)
			.silentRun();
	});

	test("forwards undefined linkDocument when removing the persisted selection with no document", async () => {
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef("persisted-target", "link-persisted"),
			undefined
		]);

		const justAddedLinkRef = makeLinkRef("just-added", "link-just-added");

		await expectSaga(enforceSingleSelection, ACTIVITY_ID, justAddedLinkRef)
			.withState(stateWithDropdownHolder("persisted-target"))
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef("persisted-target", "link-persisted"))
				})
			)
			.silentRun();
	});

	test("does not cascade-delete the real parent when the subject itself is the just-added link's target entity", async () => {
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		const linkByParticipants = vi.spyOn(LinkSelectors, "linkByParticipants");
		const subCategoriesAdd = makeSelfReferencingLinkRef(SOURCE_DOC_REF, "new-child", "link-new-child");
		const result = await expectSaga(enforceSingleSelection, ACTIVITY_ID, subCategoriesAdd)
			.withState(stateWithDropdownHolder("real-parent", CHILD_ROLE, PARENT_ROLE))
			.run();
		expect(result.effects.put).toBeUndefined();
		expect(linkByParticipants).not.toHaveBeenCalled();
	});

	test("still cascade-deletes the superseded parent on a legitimate parent-direction add", async () => {
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [
			makeLinkRef("old-parent", "link-old-parent"),
			{ v: 1 }
		]);
		const parentCategoriesAdd = makeSelfReferencingLinkRef("new-parent", SOURCE_DOC_REF, "link-new-parent");
		await expectSaga(enforceSingleSelection, ACTIVITY_ID, parentCategoriesAdd)
			.withState(stateWithDropdownHolder("old-parent", CHILD_ROLE, PARENT_ROLE))
			.put(
				RelationshipEngineActions.Commands.addChangeLog({
					activityId: ACTIVITY_ID,
					change: deletedChange(makeLinkRef("old-parent", "link-old-parent"), { v: 1 })
				})
			)
			.silentRun();
	});

	test("ignores a linkAdded on the same relationship that does not involve the subject at all", async () => {
		vi.spyOn(ChangelogSelectors, "pendingAdded").mockReturnValue(() => []);
		const linkByParticipants = vi.spyOn(LinkSelectors, "linkByParticipants");
		const unrelatedAdd = makeSelfReferencingLinkRef("other-parent", "other-child", "link-unrelated");
		const result = await expectSaga(enforceSingleSelection, ACTIVITY_ID, unrelatedAdd)
			.withState(stateWithDropdownHolder("real-parent", CHILD_ROLE, PARENT_ROLE))
			.run();
		expect(result.effects.put).toBeUndefined();
		expect(linkByParticipants).not.toHaveBeenCalled();
	});
});
