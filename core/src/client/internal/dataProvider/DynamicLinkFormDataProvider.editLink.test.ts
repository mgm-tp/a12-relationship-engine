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
const LINK_ID = "link-1";
const LINK_DOCUMENT_MODEL = "TestRelAdditionalFields";
const EDITED_LINK_DOCUMENT = { additionalFields: { liability: 90 } };

/** `selectedLinkId` is what routes `provideData` into the edit branch rather than the add branch. */
const LINK_FORM_DESCRIPTOR = {
	dynamicLinkForm: "true",
	relationshipName: RELATIONSHIP_NAME,
	sourceDocRef: "src-1",
	targetDocRef: "tgt-1",
	sourceRole: "source",
	targetRole: "target",
	selectedLinkId: LINK_ID
};

const LINK_REF = {
	id: LINK_ID,
	linkDescriptor: {
		relationshipModel: RELATIONSHIP_NAME,
		entities: [
			{ role: "source", docRef: "src-1" },
			{ role: "target", docRef: "tgt-1" }
		]
	}
};

const EXPECTED_CHANGE: Changelog.LinkDocChanged = {
	kind: "linkDocChanged",
	linkId: LINK_ID,
	linkRef: LINK_REF,
	linkDocument: EDITED_LINK_DOCUMENT,
	documentModelName: LINK_DOCUMENT_MODEL
};

/** The data holder repeats the activity descriptor so `Activity.findDefaultDataHolder` matches it. */
function linkFormActivity(): Activity {
	return {
		id: LINK_FORM_ACTIVITY_ID,
		initiatingActivityId: PARENT_ACTIVITY_ID,
		descriptor: LINK_FORM_DESCRIPTOR,
		dataHolders: [{ descriptor: LINK_FORM_DESCRIPTOR, data: { document: EDITED_LINK_DOCUMENT }, slices: {} }]
	} as unknown as Activity;
}

function saveEditedLinkForm() {
	vi.spyOn(ActivitySelectors, "activityById").mockReturnValue(() => linkFormActivity());
	vi.spyOn(FormEngineSelectors, "models").mockReturnValue(() => ({}) as never);
	vi.spyOn(ChangelogSelectors, "changelog").mockReturnValue(() => ({ changes: [], checkpoints: [] }) as never);
	vi.spyOn(LinkSelectors, "link").mockReturnValue(() => [LINK_REF, undefined] as never);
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

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.DynamicLinkFormDataProvider.editLink", () => {
	test("merges the edited link document into the initiating activity", async () => {
		await saveEditedLinkForm()
			.put(
				RelationshipEngineActions.Commands.mergeChangelog({
					activityId: PARENT_ACTIVITY_ID,
					childActivityId: LINK_FORM_ACTIVITY_ID,
					changes: [EXPECTED_CHANGE]
				})
			)
			.silentRun();
	});
});
