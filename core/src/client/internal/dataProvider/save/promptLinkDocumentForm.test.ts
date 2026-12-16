// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ActivitySelectors, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";

import type { Changelog } from "../../../../store/index.js";
import { ModelSelectors, RelationshipEngineActions, ThumbnailSelectors } from "../../../../store/index.js";
import * as reportModule from "../../../../store/internal/sagas/helpers/reportRelationshipServerErrors.js";

import { promptLinkDocumentForm } from "./promptLinkDocumentForm.js";

const ACTIVITY_ID = "parent-activity";
const CHILD_ACTIVITY_ID = "link-form-activity";
const RELATIONSHIP_NAME = "TestRel";
const LINK_ID = "link-1";
const LINK_DOCUMENT_MODEL = "TestRelAdditionalFields";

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

const MISSING_ENTRY: Changelog.LinkAdded = { kind: "linkAdded", linkId: LINK_ID, linkRef: LINK_REF };

const CONFIRMING_CHANGE: Changelog.LinkDocChanged = {
	kind: "linkDocChanged",
	linkId: LINK_ID,
	linkRef: LINK_REF,
	linkDocument: { additionalFields: { liability: 90 } },
	documentModelName: LINK_DOCUMENT_MODEL
};

function mockResolvedLinkFormModel(sourceRole: string | undefined): void {
	vi.spyOn(ModelSelectors, "resolvedLinkFormModel").mockReturnValue(
		() =>
			(sourceRole === undefined
				? undefined
				: {
						formModel: { header: { id: "LinkForm" } },
						documentModel: { header: { id: LINK_DOCUMENT_MODEL } },
						sourceRole
					}) as never
	);
}

/** Gets `promptSingleLinkDocument` past its guards and up to the point where it waits for the user. */
function promptWaitingForConfirmation() {
	const childActivity = {
		id: CHILD_ACTIVITY_ID,
		initiatingActivityId: ACTIVITY_ID,
		descriptor: { dynamicLinkForm: "true", selectedLinkId: LINK_ID }
	};

	mockResolvedLinkFormModel("source");
	vi.spyOn(ActivitySelectors, "activities").mockReturnValue(() => ({ [CHILD_ACTIVITY_ID]: childActivity }) as never);
	vi.spyOn(ThumbnailSelectors, "thumbnails").mockReturnValue(() => ({}) as never);

	return expectSaga(promptLinkDocumentForm, ACTIVITY_ID, [MISSING_ENTRY]);
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("com.mgmtp.a12.relationshipengine-core.client.dataProvider.save.promptLinkDocumentForm", () => {
	test("confirms when the link form merges its changelog into the activity", async () => {
		const { returnValue, effects } = await promptWaitingForConfirmation()
			.dispatch(
				RelationshipEngineActions.Commands.mergeChangelog({
					activityId: ACTIVITY_ID,
					childActivityId: CHILD_ACTIVITY_ID,
					changes: [CONFIRMING_CHANGE]
				})
			)
			.silentRun();

		expect(effects.put ?? []).not.toHaveLength(0);
		expect(returnValue).toBe("confirmed");
	});

	test("aborts the save without a silent 'confirmed' when nothing resolves a link form", async () => {
		mockResolvedLinkFormModel(undefined);
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: "en" }) as never);
		const reportSpy = vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return false;
		});

		const { returnValue, effects } = await expectSaga(promptLinkDocumentForm, ACTIVITY_ID, [MISSING_ENTRY]).run();

		expect(returnValue).not.toBe("confirmed");
		expect(returnValue).toMatchObject({
			errorCode: "INTERNAL_CLIENT_ERROR",
			message: expect.stringContaining(RELATIONSHIP_NAME)
		});
		expect(effects.put ?? []).toHaveLength(0);
		expect(reportSpy).toHaveBeenCalledWith(ACTIVITY_ID, [
			expect.objectContaining({
				relationshipName: RELATIONSHIP_NAME,
				errorText: expect.stringContaining("No link form is configured")
			})
		]);
	});

	test("aborts the save without a silent 'confirmed' when the resolved linkRef is malformed", async () => {
		// Only the resolved sourceRole's own entry is present, so the targetEntity lookup
		// (any entity with a different role) comes up empty — the malformed-linkRef branch.
		const malformedEntry: Changelog.LinkAdded = {
			kind: "linkAdded",
			linkId: LINK_ID,
			linkRef: {
				id: LINK_ID,
				linkDescriptor: { relationshipModel: RELATIONSHIP_NAME, entities: [{ role: "source", docRef: "src-1" }] }
			}
		};

		mockResolvedLinkFormModel("source");
		vi.spyOn(LocaleSelectors, "locale").mockReturnValue(() => ({ language: "en" }) as never);
		const reportSpy = vi.spyOn(reportModule, "reportRelationshipServerErrors").mockImplementation(function* () {
			return true;
		});

		const { returnValue, effects } = await expectSaga(promptLinkDocumentForm, ACTIVITY_ID, [malformedEntry]).run();

		expect(returnValue).not.toBe("confirmed");
		expect(returnValue).toMatchObject({ errorCode: "INTERNAL_CLIENT_ERROR" });
		expect(effects.put ?? []).toHaveLength(0);
		expect(reportSpy).toHaveBeenCalledWith(ACTIVITY_ID, [
			expect.objectContaining({
				relationshipName: RELATIONSHIP_NAME,
				errorText: expect.stringContaining("missing its source or target entity")
			})
		]);
	});
});
