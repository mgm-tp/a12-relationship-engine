// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { expectSaga } from "redux-saga-test-plan";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors, ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraph, ModelSelectors as REModelSelectors } from "../../../../store/index.js";
import { resolveSeedFromParent } from "../load/resolveSeedFromParent.js";

import {
	ACTIVITY_ID,
	buildParentDocumentGraph,
	linkEntitiesOf,
	mockFullChangelog,
	mockNonDraftingActivity,
	mockParentContext,
	OTHER_ENTITY_DOC_REF,
	PARENT_ROOT_DOC_REF,
	runMergeChanges
} from "./handleMergeSave.test-helpers.js";

const CHILD_DOC_REF = OTHER_ENTITY_DOC_REF;
const LINK_ID = "link-1";

describe("seed → merge round trip", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("keeps the parent root docRef end to end, with no sentinel left for the merge to undo", async () => {
		const parentDocumentGraph = buildParentDocumentGraph(
			[
				{ role: "source", docRef: PARENT_ROOT_DOC_REF },
				{ role: "target", docRef: CHILD_DOC_REF }
			],
			LINK_ID
		);

		mockParentContext(PARENT_ROOT_DOC_REF, parentDocumentGraph);
		// A non-CDM child declares its hops through UI models; without one the seed has nothing to follow.
		vi.spyOn(REModelSelectors, "uiModels").mockReturnValue(
			() => [{ content: { relationshipName: "FacilityToRoom", targetRole: "source" } }] as never
		);
		vi.spyOn(ClientModelSelectors, "modelByName").mockReturnValue(
			() => ({ content: { entityCharacteristics: [{ role: "source" }, { role: "target" }] } }) as never
		);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({
			instance: CHILD_DOC_REF,
			model: "RoomModel"
		}));

		const seedResult = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID }).run();
		const seededLink = seedResult.returnValue?.documentGraph?.links.byId[LINK_ID];

		if (!seededLink) {
			throw new Error("Expected resolveSeedFromParent to seed the parent's link into the child Document Graph");
		}

		// No rewrite any more: the link keeps pointing at the real parent document.
		expect(seededLink.linkRef.linkDescriptor.entities).toEqual([
			{ role: "source", docRef: PARENT_ROOT_DOC_REF },
			{ role: "target", docRef: CHILD_DOC_REF }
		]);

		mockNonDraftingActivity();
		mockFullChangelog();

		const childAuthoredChange = {
			kind: "linkDocChanged" as const,
			linkId: LINK_ID,
			linkRef: seededLink.linkRef,
			inherited: false,
			documentModelName: "LinkDocModel",
			path: [],
			value: "new value"
		};
		const mergedChanges = await runMergeChanges([childAuthoredChange]);

		expect(linkEntitiesOf(mergedChanges[0])).toEqual([
			{ role: "source", docRef: PARENT_ROOT_DOC_REF },
			{ role: "target", docRef: CHILD_DOC_REF }
		]);
		expect(JSON.stringify(mergedChanges)).not.toContain(DocumentGraph.ROOT_DOC_REF);
	});
});
