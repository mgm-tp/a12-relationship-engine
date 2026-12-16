// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { test, expect, describe } from "vitest";

import { captureLinkDocRef } from "./captureLinkDocRef.js";

const ACTIVITY_ID = "test-activity";
const LINK_ID = "link-1";

function stateWithDocumentGraphHolder(linkDocRef: string | null | undefined): object {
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

function stateWithNoDocumentGraphHolder(): object {
	return { activities: { [ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: {}, dataHolders: [] } } };
}

describe("com.mgmtp.a12.relationshipengine-core.store.sagas.helpers.captureLinkDocRef", () => {
	test("returns the link's linkDocRef from the Document Graph", async () => {
		const result = await expectSaga(captureLinkDocRef, ACTIVITY_ID, LINK_ID)
			.withState(stateWithDocumentGraphHolder("docRef/42"))
			.run();

		expect(result.returnValue).toBe("docRef/42");
	});

	test("returns undefined when the link has no own document", async () => {
		const result = await expectSaga(captureLinkDocRef, ACTIVITY_ID, LINK_ID)
			.withState(stateWithDocumentGraphHolder(null))
			.run();

		expect(result.returnValue).toBeUndefined();
	});

	test("returns undefined when there is no Document Graph data holder", async () => {
		const result = await expectSaga(captureLinkDocRef, ACTIVITY_ID, LINK_ID)
			.withState(stateWithNoDocumentGraphHolder())
			.run();

		expect(result.returnValue).toBeUndefined();
	});

	test("returns undefined when the linkId is not present in the Document Graph", async () => {
		const result = await expectSaga(captureLinkDocRef, ACTIVITY_ID, "unknown-link")
			.withState(stateWithDocumentGraphHolder("docRef/42"))
			.run();

		expect(result.returnValue).toBeUndefined();
	});
});
