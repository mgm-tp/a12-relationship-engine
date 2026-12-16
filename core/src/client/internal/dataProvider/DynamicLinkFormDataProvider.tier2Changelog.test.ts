// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, test, vi } from "vitest";

import type { Activity, DataProvider } from "@com.mgmtp.a12.client/client-core";
import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";
import { FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

import type { Changelog } from "../../../store/index.js";
import { ChangelogSelectors, LinkSelectors, ModelSelectors, RelationshipEngineActions } from "../../../store/index.js";

import { createRelationshipEngineDynamicLinkFormDataProvider } from "./DynamicLinkFormDataProvider.js";

const LINK_FORM_ACTIVITY_ID = "link-form-activity";
const PARENT_ACTIVITY_ID = "parent-activity";
const RELATIONSHIP_NAME = "TestRel";
const LINK_ID = "__NEW__/TestRel/1";
const LINK_DOCUMENT_MODEL = "TestRelAdditionalFields";
const EDITED_LINK_DOCUMENT = { additionalFields: { liability: 90 } };
const PREDECESSOR_LINK_REF = "TestRel/predecessor-1";
const STALE_PREDECESSOR_LINK_REF = "TestRel/predecessor-stale";
const LATEST_PREDECESSOR_LINK_REF = "TestRel/predecessor-latest";

const LINK_FORM_DESCRIPTOR = {
	dynamicLinkForm: "true",
	relationshipName: RELATIONSHIP_NAME,
	sourceDocRef: "src-1",
	targetDocRef: "tgt-1",
	sourceRole: "source",
	targetRole: "target",
	selectedLinkId: LINK_ID
};

function linkFormActivity(): Activity {
	return {
		id: LINK_FORM_ACTIVITY_ID,
		initiatingActivityId: PARENT_ACTIVITY_ID,
		descriptor: LINK_FORM_DESCRIPTOR,
		dataHolders: [{ descriptor: LINK_FORM_DESCRIPTOR, data: { document: EDITED_LINK_DOCUMENT }, slices: {} }]
	} as unknown as Activity;
}

function inheritedLinkAdded(): Changelog.LinkAdded {
	return {
		kind: "linkAdded",
		linkId: LINK_ID,
		linkRef: {
			id: LINK_ID,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_NAME,
				entities: [
					{ role: "source", docRef: "src-1" },
					{ role: "target", docRef: "tgt-1" }
				],
				predecessorLinkRef: PREDECESSOR_LINK_REF
			}
		},
		inherited: true
	};
}

/** The Document Graph holder's `.data` has already been overwritten by a post-init load, so
 * `LinkSelectors.link` returns nothing even though the changelog still holds the inherited entry. */
function saveEditedLinkForm(changelogChanges: Changelog.Change[]) {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => linkFormActivity());
	vi.spyOn(FormEngineSelectors, "models").mockReturnValue(() => ({}) as never);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(
		() => ({ changes: changelogChanges, checkpoints: [] }) as never
	);
	vi.spyOn(LinkSelectors, "link").mockReturnValue(() => [undefined, undefined] as never);
	vi.spyOn(ModelSelectors, "linkDocumentModelName").mockReturnValue(() => LINK_DOCUMENT_MODEL);

	const provider = createRelationshipEngineDynamicLinkFormDataProvider();
	const config = {
		activityId: LINK_FORM_ACTIVITY_ID,
		operation: "save",
		dataHolders: [],
		details: { saving: { done: () => ({ type: "SAVING_DONE" }) } }
	} as unknown as DataProvider.ProvideDataConfig;

	return expectSaga(provider.provideData.bind(provider), config);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.DynamicLinkFormDataProvider.tier2Changelog", () => {
	test("recovers the link from the changelog when the Document Graph no longer holds it, preserving predecessorLinkRef", async () => {
		const linkAdded = inheritedLinkAdded();
		const expectedChange: Changelog.LinkDocChanged = {
			kind: "linkDocChanged",
			linkId: LINK_ID,
			linkRef: linkAdded.linkRef,
			linkDocument: EDITED_LINK_DOCUMENT,
			documentModelName: LINK_DOCUMENT_MODEL
		};

		await saveEditedLinkForm([linkAdded])
			.put(
				RelationshipEngineActions.Commands.mergeChangelog({
					activityId: PARENT_ACTIVITY_ID,
					childActivityId: LINK_FORM_ACTIVITY_ID,
					changes: [expectedChange]
				})
			)
			.silentRun();
	});

	test("prefers the most recent matching changelog entry so an already-edited link document is not resurrected stale", async () => {
		const linkAdded = inheritedLinkAdded();
		const staleLinkRef = {
			id: LINK_ID,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_NAME,
				entities: [
					{ role: "source", docRef: "src-1" },
					{ role: "target", docRef: "tgt-1" }
				],
				predecessorLinkRef: STALE_PREDECESSOR_LINK_REF
			}
		};
		const staleLinkDocChanged: Changelog.LinkDocChanged = {
			kind: "linkDocChanged",
			linkId: LINK_ID,
			linkRef: staleLinkRef,
			linkDocument: { additionalFields: { liability: 10 } },
			documentModelName: LINK_DOCUMENT_MODEL
		};
		const latestLinkRef = {
			id: LINK_ID,
			linkDescriptor: {
				relationshipModel: RELATIONSHIP_NAME,
				entities: [
					{ role: "source", docRef: "src-1" },
					{ role: "target", docRef: "tgt-1" }
				],
				predecessorLinkRef: LATEST_PREDECESSOR_LINK_REF
			}
		};
		const latestLinkDocChanged: Changelog.LinkDocChanged = {
			kind: "linkDocChanged",
			linkId: LINK_ID,
			linkRef: latestLinkRef,
			linkDocument: { additionalFields: { liability: 50 } },
			documentModelName: LINK_DOCUMENT_MODEL
		};

		const expectedChange: Changelog.LinkDocChanged = {
			kind: "linkDocChanged",
			linkId: LINK_ID,
			linkRef: latestLinkRef,
			linkDocument: EDITED_LINK_DOCUMENT,
			documentModelName: LINK_DOCUMENT_MODEL
		};

		await saveEditedLinkForm([linkAdded, staleLinkDocChanged, latestLinkDocChanged])
			.put(
				RelationshipEngineActions.Commands.mergeChangelog({
					activityId: PARENT_ACTIVITY_ID,
					childActivityId: LINK_FORM_ACTIVITY_ID,
					changes: [expectedChange]
				})
			)
			.silentRun();
	});
});
