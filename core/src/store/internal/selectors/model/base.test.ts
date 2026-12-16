// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { vi, test, expect, describe, afterEach } from "vitest";

import type { Model as BaseModel } from "@com.mgmtp.a12.base/base-model-api";
import { ModelSelectors as ClientModelSelectors } from "@com.mgmtp.a12.client/client-core";

import { formModelIndex, isLinkFormRegionOwner } from "./base.js";

const ACTIVITY_ID = "test-activity";

function fakeFormModel(id: string): BaseModel {
	return {
		header: { id, modelType: "form", modelVersion: "1" },
		content: {
			subHeaderBox: {},
			footerBox: {},
			screens: [],
			fieldConfiguration: {},
			groupConfiguration: {},
			defaults: {}
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.model.base", () => {
	describe("formModelIndex", () => {
		afterEach(() => vi.restoreAllMocks());

		test("returns undefined when the activity does not exist", () => {
			expect(formModelIndex(ACTIVITY_ID)({ activities: {} })).toBeUndefined();
		});

		test("returns undefined when no form model is found in the scene", () => {
			vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(() => undefined);
			const state = { activities: { [ACTIVITY_ID]: { descriptor: { model: "Doc" }, dataHolders: [] } } };

			expect(formModelIndex(ACTIVITY_ID)(state)).toBeUndefined();
		});

		test("builds a FormModelIndex from the resolved form model", () => {
			vi.spyOn(ClientModelSelectors, "modelInScene").mockReturnValue(() => fakeFormModel("MyForm"));
			const state = { activities: { [ACTIVITY_ID]: { descriptor: { model: "Doc" }, dataHolders: [] } } };

			expect(formModelIndex(ACTIVITY_ID)(state)).toEqual({
				byId: {},
				ancestorDetachedRepeatById: {},
				elementIdByUiModelId: {},
				pathById: {}
			});
		});
	});

	describe("isLinkFormRegionOwner", () => {
		test("returns true when the activity initiated the currently open dynamic link form", () => {
			const state = {
				activities: {
					[ACTIVITY_ID]: { descriptor: {}, dataHolders: [] },
					"link-form": { descriptor: { dynamicLinkForm: "true" }, initiatingActivityId: ACTIVITY_ID, dataHolders: [] }
				}
			};

			expect(isLinkFormRegionOwner(ACTIVITY_ID)(state)).toBe(true);
		});

		test("returns false when no dynamic link form activity exists", () => {
			const state = { activities: { [ACTIVITY_ID]: { descriptor: {}, dataHolders: [] } } };

			expect(isLinkFormRegionOwner(ACTIVITY_ID)(state)).toBe(false);
		});

		test("returns false when the dynamic link form was initiated by a different activity", () => {
			const state = {
				activities: {
					[ACTIVITY_ID]: { descriptor: {}, dataHolders: [] },
					"link-form": {
						descriptor: { dynamicLinkForm: "true" },
						initiatingActivityId: "other-activity",
						dataHolders: []
					}
				}
			};

			expect(isLinkFormRegionOwner(ACTIVITY_ID)(state)).toBe(false);
		});
	});
});
