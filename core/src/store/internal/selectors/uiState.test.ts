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

// Covers: UiStateSelectors.dialog, UiStateSelectors.selectedItem, UiStateSelectors.SelectedItemRef,
// UiStateSelectors.hasActiveChildActivity

import { test, expect, describe } from "vitest";

import { Dialog, RelationshipEngineUiState } from "../state.js";

import { UiStateSelectors } from "./uiState.js";

const ACTIVITY_ID = "test-activity";
const CHILD_ACTIVITY_ID = "test-child-activity";
const DESCRIPTOR = { type: "selected", feature: "relationship", instanceId: "instance-1" };

function stateWithUiState(dialog: Dialog): object {
	const uiState: RelationshipEngineUiState = { dialog };

	return {
		activities: {
			[ACTIVITY_ID]: {
				id: ACTIVITY_ID,
				descriptor: DESCRIPTOR,
				dataHolders: [
					{
						descriptor: DESCRIPTOR,
						slices: { [RelationshipEngineUiState.SLICE_KEY]: uiState }
					}
				]
			}
		}
	};
}

function stateWithChildActivity(childDescriptor: object | undefined): object {
	return {
		activities: {
			[ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: DESCRIPTOR, dataHolders: [] },
			...(childDescriptor
				? {
						[CHILD_ACTIVITY_ID]: {
							id: CHILD_ACTIVITY_ID,
							initiatingActivityId: ACTIVITY_ID,
							descriptor: childDescriptor,
							dataHolders: []
						}
					}
				: {})
		}
	};
}

describe("com.mgmtp.a12.relationshipengine-core.store.selectors.uiState", () => {
	describe("UiStateSelectors.dialog", () => {
		test("returns the open dialog from the default data holder's UI state slice", () => {
			const dialog: Dialog = {
				type: Dialog.Type.VARIANT_SELECTION,
				targetDocumentModelId: "TargetModel",
				context: {
					activityId: ACTIVITY_ID,
					instanceId: "instance-1",
					relationshipName: "TestRelationship",
					targetRole: "targetRole",
					sourceDocRef: "src-1",
					sourceRole: "sourceRole"
				}
			};

			const result = UiStateSelectors.dialog(ACTIVITY_ID)(stateWithUiState(dialog));

			expect(result).toEqual(dialog);
		});

		test("returns null when no dialog is open", () => {
			const result = UiStateSelectors.dialog(ACTIVITY_ID)(stateWithUiState(null));

			expect(result).toBeNull();
		});

		test("returns null when the activity has no relationship engine UI state slice", () => {
			const state = {
				activities: {
					[ACTIVITY_ID]: { id: ACTIVITY_ID, descriptor: DESCRIPTOR, dataHolders: [] }
				}
			};

			expect(UiStateSelectors.dialog(ACTIVITY_ID)(state)).toBeNull();
		});
	});

	describe("UiStateSelectors.selectedItem", () => {
		test("resolves the selected item reference from the child activity's descriptor", () => {
			const state = stateWithChildActivity({ instance: "doc-1", selectedLinkId: "link-1" });

			const result = UiStateSelectors.selectedItem(ACTIVITY_ID)(state);

			expect(result).toEqual({ docRef: "doc-1", linkId: "link-1" });
		});

		test("returns undefined when there is no child activity", () => {
			const state = stateWithChildActivity(undefined);

			expect(UiStateSelectors.selectedItem(ACTIVITY_ID)(state)).toBeUndefined();
		});

		test("returns undefined when the child activity has no selected link id", () => {
			const state = stateWithChildActivity({ instance: "doc-1" });

			expect(UiStateSelectors.selectedItem(ACTIVITY_ID)(state)).toBeUndefined();
		});
	});

	describe("UiStateSelectors.hasActiveChildActivity", () => {
		test("returns false when there is no child activity", () => {
			const state = stateWithChildActivity(undefined);

			expect(UiStateSelectors.hasActiveChildActivity(ACTIVITY_ID)(state)).toBe(false);
		});

		test("returns true for the edit flow, where the child descriptor carries instance and selectedLinkId", () => {
			const state = stateWithChildActivity({ instance: "doc-1", selectedLinkId: "link-1" });

			expect(UiStateSelectors.hasActiveChildActivity(ACTIVITY_ID)(state)).toBe(true);
		});

		test("returns true for the add flow, where the child descriptor carries instance but no selectedLinkId", () => {
			const state = stateWithChildActivity({ instance: "doc-1" });

			expect(UiStateSelectors.hasActiveChildActivity(ACTIVITY_ID)(state)).toBe(true);
		});

		test("returns false for an unknown activity id without throwing", () => {
			const state = stateWithChildActivity({ instance: "doc-1", selectedLinkId: "link-1" });

			expect(() => UiStateSelectors.hasActiveChildActivity("unknown-activity")(state)).not.toThrow();
			expect(UiStateSelectors.hasActiveChildActivity("unknown-activity")(state)).toBe(false);
		});

		test("returns false for an empty activity id without throwing", () => {
			const state = stateWithChildActivity({ instance: "doc-1", selectedLinkId: "link-1" });

			expect(() => UiStateSelectors.hasActiveChildActivity("")(state)).not.toThrow();
			expect(UiStateSelectors.hasActiveChildActivity("")(state)).toBe(false);
		});

		test("returns the same value on repeated calls against an unchanged state", () => {
			const state = stateWithChildActivity({ instance: "doc-1", selectedLinkId: "link-1" });

			const first = UiStateSelectors.hasActiveChildActivity(ACTIVITY_ID)(state);
			const second = UiStateSelectors.hasActiveChildActivity(ACTIVITY_ID)(state);

			expect(first).toBe(true);
			expect(second).toBe(first);
		});
	});
});
