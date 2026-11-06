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

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineEvents } from "../../../models/index.js";
import { RelationshipEngineActions } from "../actions.js";
import { LinkSelectors } from "../selectors/link.js";
import { ModelSelectors } from "../selectors/model.js";

import { onLinkDeletedMiddleware } from "./onLinkDeleted.js";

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

function stateWithSelectedItemsHolder(): object {
	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				dataHolders: [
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
		}
	};
}

function deleteLinkAction() {
	return RelationshipEngineActions.Events.onDraftingRowClicked({
		activityId: ACTIVITY_ID,
		documentId: TARGET_DOC_REF,
		linkId: undefined,
		dataHolderDescriptor: { type: "selected", feature: "relationship", instanceId: INSTANCE_ID },
		customEvent: RelationshipEngineEvents.DELETE_LINK
	});
}

function dispatchThroughMiddleware(state: object) {
	const dispatch = vi.fn();
	const next = vi.fn((a: unknown) => a);
	const store = { getState: () => state, dispatch };

	onLinkDeletedMiddleware(store as never)(next)(deleteLinkAction());

	return { dispatch, next };
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.store.middlewares.onLinkDeleted", () => {
	test("captures the resolved link document from the participants lookup into the dispatched event", () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [makeLinkRef(), { v: 1 }]);

		const { dispatch } = dispatchThroughMiddleware(stateWithSelectedItemsHolder());

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({
					activityId: ACTIVITY_ID,
					linkId: LINK_ID,
					linkRef: makeLinkRef(),
					linkDocument: { v: 1 }
				})
			})
		);
	});

	test("forwards undefined when the resolved link has no document", () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [makeLinkRef(), undefined]);

		const { dispatch } = dispatchThroughMiddleware(stateWithSelectedItemsHolder());

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({
				payload: expect.objectContaining({ linkRef: makeLinkRef(), linkDocument: undefined })
			})
		);
	});

	test("stale dispatch: no link found for an already-processed delete does not dispatch linkDeleted", () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => false);
		vi.spyOn(LinkSelectors, "linkByParticipants").mockReturnValue(() => [undefined, undefined]);

		const { dispatch, next } = dispatchThroughMiddleware(stateWithSelectedItemsHolder());

		expect(next).toHaveBeenCalledTimes(1);
		expect(dispatch).not.toHaveBeenCalledWith(
			expect.objectContaining({ type: RelationshipEngineActions.Events.linkDeleted.type })
		);
	});

	test("excludeMode branch: captures the document from the direct link lookup", () => {
		vi.spyOn(ModelSelectors, "isExcludeMode").mockReturnValue(() => true);
		vi.spyOn(LinkSelectors, "link").mockReturnValue(() => [makeLinkRef(), { v: 2 }]);

		const state = stateWithSelectedItemsHolder();
		const action = RelationshipEngineActions.Events.onDraftingRowClicked({
			activityId: ACTIVITY_ID,
			documentId: TARGET_DOC_REF,
			linkId: LINK_ID,
			dataHolderDescriptor: { type: "selected", feature: "relationship", instanceId: INSTANCE_ID },
			customEvent: RelationshipEngineEvents.DELETE_LINK
		});

		const dispatch = vi.fn();
		const next = vi.fn((a: unknown) => a);
		const store = { getState: () => state, dispatch };

		onLinkDeletedMiddleware(store as never)(next)(action);

		expect(dispatch).toHaveBeenCalledWith(
			expect.objectContaining({ payload: expect.objectContaining({ linkDocument: { v: 2 } }) })
		);
	});
});
