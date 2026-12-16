// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { describe, expect, it } from "vitest";

import { NEW_INSTANCE_IDENTIFIER } from "@com.mgmtp.a12.client/client-core";

import { buildOpenLinkFormAction } from "./openLinkFormActivity.js";

const FORM_MODEL = { header: { id: "LinkForm_Fm" } } as never;
const DOCUMENT_MODEL = { header: { id: "LinkDoc_Dc" } } as never;

const BASE_PARAMS = {
	activityId: "parent-activity",
	formModel: FORM_MODEL,
	documentModel: DOCUMENT_MODEL,
	sourceDocRef: "Source/1",
	sourceRole: "source",
	relationshipName: "SourceTarget_Re",
	targetDocRef: "Target/1",
	targetRole: "target"
};

describe("com.mgmtp.a12.relationshipengine-core.store.utils.openLinkFormActivity", () => {
	it("keys the descriptor by NEW_INSTANCE_IDENTIFIER when linkId is set but linkDocRef is not (collect a missing link document on an inherited link)", () => {
		const action = buildOpenLinkFormAction({ ...BASE_PARAMS, linkId: "__NEW__/SourceTarget_Re/1" });

		expect(action.payload.activity.descriptor.instance).toBe(NEW_INSTANCE_IDENTIFIER);
	});

	it("A12RE-338: keys the descriptor by linkDocRef, unchanged, when editing an existing link document", () => {
		const action = buildOpenLinkFormAction({
			...BASE_PARAMS,
			linkId: "link-1",
			linkDocRef: "LinkDoc_Dc/1",
			linkDocument: { field: "value" }
		});

		expect(action.payload.activity.descriptor.instance).toBe("LinkDoc_Dc/1");
	});

	it("keys the descriptor by NEW_INSTANCE_IDENTIFIER when adding a brand-new link from a widget (linkId undefined)", () => {
		const action = buildOpenLinkFormAction(BASE_PARAMS);

		expect(action.payload.activity.descriptor.instance).toBe(NEW_INSTANCE_IDENTIFIER);
	});
});
