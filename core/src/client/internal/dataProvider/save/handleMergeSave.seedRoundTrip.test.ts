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
import { afterEach, describe, expect, it, vi } from "vitest";

import { ActivitySelectors } from "@com.mgmtp.a12.client/client-core";

import { DocumentGraph } from "../../../../store/index.js";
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

	it("undoes the parent-root rewrite that resolveSeedFromParent itself produced", async () => {
		const parentDocumentGraph = buildParentDocumentGraph(
			[
				{ role: "source", docRef: PARENT_ROOT_DOC_REF },
				{ role: "target", docRef: CHILD_DOC_REF }
			],
			LINK_ID
		);

		mockParentContext(PARENT_ROOT_DOC_REF, parentDocumentGraph);
		vi.spyOn(ActivitySelectors, "activityPropById").mockReturnValue(() => ({
			instance: CHILD_DOC_REF,
			model: "RoomModel"
		}));

		const seedResult = await expectSaga(resolveSeedFromParent, { activityId: ACTIVITY_ID }).run();
		const seededLink = seedResult.returnValue?.documentGraph?.links.byId[LINK_ID];

		if (!seededLink) {
			throw new Error("Expected resolveSeedFromParent to seed the parent's link into the child Document Graph");
		}

		expect(seededLink.linkRef.linkDescriptor.entities).toEqual([
			{ role: "source", docRef: DocumentGraph.ROOT_DOC_REF },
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
