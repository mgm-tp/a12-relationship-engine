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

// `isExcludeMode`'s exclude chain lives in `base.excludeMode.test.ts` to keep this file <200 lines.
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
