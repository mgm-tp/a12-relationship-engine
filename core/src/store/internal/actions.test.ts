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

// Covers: RelationshipEngineActions.Commands.addChangeLog, .addChangeLogs,
//         RelationshipEngineActions.Events.linkAdded, .linkDeleted, .onDraftingLinkClicked

import { test, expect, describe } from "vitest";

import { isType } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";
import type { Relationship } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RelationshipEngineActions } from "./actions.js";
import type { Changelog } from "./state.js";

const ACTIVITY_ID = "test-activity";

const LINK_REF: Relationship.LinkRef = {
	id: "link-1",
	linkDescriptor: {
		relationshipModel: "TestRel",
		entities: [
			{ role: "source", docRef: "src-1" },
			{ role: "target", docRef: "tgt-1" }
		]
	}
};

const LINK_ADDED_CHANGE: Changelog.LinkAdded = { kind: "linkAdded", linkId: "link-1", linkRef: LINK_REF };

describe("com.mgmtp.a12.relationshipengine-core.store.actions.RelationshipEngineActions", () => {
	describe("Commands.addChangeLog", () => {
		test("has a stable action type string", () => {
			expect(RelationshipEngineActions.Commands.addChangeLog.type).toBe("RelationshipEngine/Command/ADD_CHANGE_LOG");
		});

		test("passes the payload through unchanged", () => {
			const action = RelationshipEngineActions.Commands.addChangeLog({
				activityId: ACTIVITY_ID,
				change: LINK_ADDED_CHANGE
			});

			expect(action.payload.activityId).toBe(ACTIVITY_ID);
			expect(action.payload.change).toEqual(LINK_ADDED_CHANGE);
		});

		test("isType matches its own creator and rejects a different one", () => {
			const action = RelationshipEngineActions.Commands.addChangeLog({
				activityId: ACTIVITY_ID,
				change: LINK_ADDED_CHANGE
			});

			expect(isType(action, RelationshipEngineActions.Commands.addChangeLog)).toBe(true);
			expect(isType(action, RelationshipEngineActions.Commands.addChangeLogs)).toBe(false);
		});

		test("is reachable at RelationshipEngineActions.Commands.addChangeLog", () => {
			expect(typeof RelationshipEngineActions.Commands.addChangeLog).toBe("function");
		});
	});

	describe("Commands.addChangeLogs", () => {
		const linkDeletedChange: Changelog.LinkDeleted = { kind: "linkDeleted", linkId: "link-2", linkRef: LINK_REF };
		const changes: Changelog.Change[] = [LINK_ADDED_CHANGE, linkDeletedChange];

		test("has a stable action type string", () => {
			expect(RelationshipEngineActions.Commands.addChangeLogs.type).toBe("RelationshipEngine/Command/ADD_CHANGE_LOGS");
		});

		test("passes the payload through unchanged", () => {
			const action = RelationshipEngineActions.Commands.addChangeLogs({ activityId: ACTIVITY_ID, changes });

			expect(action.payload.activityId).toBe(ACTIVITY_ID);
			expect(action.payload.changes).toEqual(changes);
		});

		test("isType matches its own creator and rejects a different one", () => {
			const action = RelationshipEngineActions.Commands.addChangeLogs({ activityId: ACTIVITY_ID, changes });

			expect(isType(action, RelationshipEngineActions.Commands.addChangeLogs)).toBe(true);
			expect(isType(action, RelationshipEngineActions.Commands.addChangeLog)).toBe(false);
		});

		test("is reachable at RelationshipEngineActions.Commands.addChangeLogs", () => {
			expect(typeof RelationshipEngineActions.Commands.addChangeLogs).toBe("function");
		});
	});

	describe("Events.linkAdded", () => {
		const payload = {
			activityId: ACTIVITY_ID,
			linkRef: LINK_REF,
			linkDocument: { foo: "bar" },
			groupPath: [{ elementName: "group" }, { elementName: "path" }],
			docRef: "doc-1",
			targetDocument: { baz: "qux" },
			targetDocumentModelName: "TargetModel"
		};

		test("has a stable action type string", () => {
			expect(RelationshipEngineActions.Events.linkAdded.type).toBe("RelationshipEngine/Event/LINK_ADDED");
		});

		test("passes the payload through unchanged", () => {
			const action = RelationshipEngineActions.Events.linkAdded(payload);

			expect(action.payload).toEqual(payload);
		});

		test("isType matches its own creator and rejects a different one", () => {
			const action = RelationshipEngineActions.Events.linkAdded(payload);

			expect(isType(action, RelationshipEngineActions.Events.linkAdded)).toBe(true);
			expect(isType(action, RelationshipEngineActions.Events.linkDeleted)).toBe(false);
		});

		test("is reachable at RelationshipEngineActions.Events.linkAdded", () => {
			expect(typeof RelationshipEngineActions.Events.linkAdded).toBe("function");
		});
	});

	describe("Events.linkDeleted", () => {
		const payload = { activityId: ACTIVITY_ID, linkId: "link-1", linkRef: LINK_REF };

		test("has a stable action type string", () => {
			expect(RelationshipEngineActions.Events.linkDeleted.type).toBe("RelationshipEngine/Event/LINK_DELETED");
		});

		test("passes the payload through unchanged", () => {
			const action = RelationshipEngineActions.Events.linkDeleted(payload);

			expect(action.payload).toEqual(payload);
		});

		test("isType matches its own creator and rejects a different one", () => {
			const action = RelationshipEngineActions.Events.linkDeleted(payload);

			expect(isType(action, RelationshipEngineActions.Events.linkDeleted)).toBe(true);
			expect(isType(action, RelationshipEngineActions.Events.linkAdded)).toBe(false);
		});

		test("is reachable at RelationshipEngineActions.Events.linkDeleted", () => {
			expect(typeof RelationshipEngineActions.Events.linkDeleted).toBe("function");
		});
	});

	describe("Events.onDraftingLinkClicked", () => {
		const payload = {
			activityId: ACTIVITY_ID,
			documentId: "doc-1",
			linkId: "link-1",
			dataHolderDescriptor: { type: "dropdown", feature: "relationship" },
			customEvent: "custom-event-name"
		};

		test("has a stable action type string", () => {
			expect(RelationshipEngineActions.Events.onDraftingLinkClicked.type).toBe(
				"RelationshipEngine/Event/ON_DRAFTING_LINK_CLICKED"
			);
		});

		test("passes the payload through unchanged", () => {
			const action = RelationshipEngineActions.Events.onDraftingLinkClicked(payload);

			expect(action.payload).toEqual(payload);
		});

		test("isType matches its own creator and rejects a different one", () => {
			const action = RelationshipEngineActions.Events.onDraftingLinkClicked(payload);

			expect(isType(action, RelationshipEngineActions.Events.onDraftingLinkClicked)).toBe(true);
			expect(isType(action, RelationshipEngineActions.Events.linkAdded)).toBe(false);
		});

		test("is reachable at RelationshipEngineActions.Events.onDraftingLinkClicked", () => {
			expect(typeof RelationshipEngineActions.Events.onDraftingLinkClicked).toBe("function");
		});
	});
});
