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

import { RelationshipEngineActions } from "../actions.js";
import { ModelSelectors } from "../selectors/model.js";
import type { Changelog } from "../state.js";

import * as clearRelationshipServerErrorsModule from "./helpers/clearRelationshipServerErrors.js";
import * as reloadAndPropagateModule from "./helpers/reloadAndPropagate.js";
import { linkLifecycleSaga } from "./linkLifecycleSaga.js";

const ACTIVITY_ID = "test-activity";
const RELATIONSHIP_NAME = "TestRel";
const LINK_ID = "link-1";

function makeLinkRef(): Relationship.LinkRef {
	return {
		id: LINK_ID,
		linkDescriptor: {
			relationshipModel: RELATIONSHIP_NAME,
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

function deletedChange(linkRef: Relationship.LinkRef, linkDocument?: object): Changelog.LinkDeleted {
	return { kind: "linkDeleted", linkId: LINK_ID, linkRef, linkDocument };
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
});
