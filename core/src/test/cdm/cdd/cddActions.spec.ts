// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { test, expect, describe } from "vitest";

import type { Action } from "@com.mgmtp.a12.client/typescript-fsa-redux-5-compat";

import {
	addCddLink,
	changeCddDocument,
	type AddCddLinkPayload,
	type ChangeCddDocumentPayload
} from "../../../internal/cdm/cdd/redux/actions.js";
import { createLinkDescriptor } from "../../mocks/relationships/mocks.js";

describe("Change cdd actions", () => {
	describe("addCddLink is an ActionCreator which", () => {
		describe("given the id of an activity, for which a cdd link was added", () => {
			test("creates an addCddLink action for this activity.", () => {
				const payload: AddCddLinkPayload = {
					activityId: "1",
					targetRole: "role",
					linkDescriptor: createLinkDescriptor("a", "b", "c", "d", "e"),
					setDirty: true
				};
				const expectedAction: Action<AddCddLinkPayload> = {
					type: addCddLink.type,
					payload
				};

				expect(addCddLink(payload)).toEqual(expectedAction);
			});

			describe("and given an optional link and target document", () => {
				test("creates an addCddLink action for this activity.", () => {
					const payload: AddCddLinkPayload = {
						activityId: "1",
						targetRole: "role",
						linkDescriptor: createLinkDescriptor("a", "b", "c", "d", "e"),
						linkDoc: { document: { key: "value" }, documentModelName: "linkDocModel" },
						targetDoc: {
							document: { key: "value2" },
							documentModelName: "test"
						},
						setDirty: true
					};
					const expectedAction: Action<AddCddLinkPayload> = {
						type: addCddLink.type,
						payload
					};

					expect(addCddLink(payload)).toEqual(expectedAction);
				});
			});
		});
	});

	describe("changeCddDocument is an ActionCreator which", () => {
		describe("given the id of an activity, for which a cdd document was changed", () => {
			test("creates a changeCddDocument action for this activity.", () => {
				const payload: ChangeCddDocumentPayload = {
					activityId: "1",
					document: { key: "value" },
					changes: {
						change: {
							type: "ValueChanged",
							path: []
						}
					},
					modelGraph: { documentModels: [], composeDocumentModels: [], relationshipModels: [] }
				};
				const expectedAction: Action<ChangeCddDocumentPayload> = {
					type: changeCddDocument.type,
					payload
				};
				expect(changeCddDocument(payload)).toEqual(expectedAction);
			});
		});
	});
});
