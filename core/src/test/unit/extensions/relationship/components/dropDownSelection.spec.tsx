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

import React from "react";

import { render, screen, within, configure } from "@testing-library/react";
import { vi, test, expect, describe, afterAll, afterEach, beforeEach } from "vitest";

import type { DropDownItem } from "@com.mgmtp.a12.widgets/widgets-core";

import { DropDownSelection, type Relationship } from "../../../../../internal/relationship/index.js";
import type {
	Items,
	SingleSelectionItem,
	SingleSelectionProps
} from "../../../../../internal/relationship/ui/components/api.js";
import { TestWrapper } from "../../../../utils/rtl/testWrapper.js";

// testIdAttribute is a global testing-library singleton: with isolate:false (vitest.shared.js),
// test files can share a worker's module registry, so this must be restored or it leaks into
// whichever file runs next in the same worker.
configure({ testIdAttribute: "data-role" });
afterAll(() => configure({ testIdAttribute: "data-testid" }));

const capturedAutocompleteValues: (string | DropDownItem | undefined)[] = [];

/*
 * Records the value DropDownSelection renders into Autocomplete (`value={editItem || selectedItem}`)
 * by wrapping the two accessors that produce it. Replacing Autocomplete via vi.mock is not an option:
 * a hoisted module mock does not apply once another test file has loaded widgets-core into the shared
 * module registry (vitest runs with isolate: false), and Autocomplete cannot be spied on directly
 * because an ESM namespace object is not configurable.
 */
interface DropDownSelectionInternals {
	getSelectedItem: () => DropDownItem | undefined;
	getEditItem: () => DropDownItem | undefined;
}

beforeEach(function recordRenderedAutocompleteValue() {
	const prototype = DropDownSelection.prototype as unknown as DropDownSelectionInternals;
	const originalGetSelectedItem = prototype.getSelectedItem;
	const originalGetEditItem = prototype.getEditItem;
	let selectedItem: DropDownItem | undefined;

	vi.spyOn(prototype, "getSelectedItem").mockImplementation(function getSelectedItem(this: unknown) {
		selectedItem = originalGetSelectedItem.call(this);

		return selectedItem;
	});

	vi.spyOn(prototype, "getEditItem").mockImplementation(function getEditItem(this: unknown) {
		const editItem = originalGetEditItem.call(this);

		capturedAutocompleteValues.push(editItem || selectedItem);

		return editItem;
	});
});

afterEach(function restoreAccessors() {
	vi.restoreAllMocks();
});

const TEST_LABEL = "test component";
const TEST_ITEMS_FULL_COUNT = 10;
const TEST_LOCALIZABLE_KEY_PREFIX = "test-prefix-";
const ADDITIONAL_PROPERTIES_TITLE = "Additional properties";

describe("com.mgmtp.a12.relationshipengine-core.relationship-engine.DropDownSelection", () => {
	describe("readonly", () => {
		test("should render a readonly autocomplete input", () => {
			render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: true })} />
				</TestWrapper>
			);

			const autocomplete = screen.getByTestId("autocomplete");
			const autocompleteInput = within(autocomplete).getByTestId("text-field-input");

			expect(autocompleteInput).toHaveAttribute("readonly");
		});

		describe("when an item is selected and there are form models for the link document modal form present", () => {
			test("should render a readonly autocomplete with an additional properties suffix button", async () => {
				render(
					<TestWrapper>
						<DropDownSelection
							{...createTestProps({
								readonly: true,
								itemSelected: true,
								editItemFormModelsPresent: true
							})}
						/>
					</TestWrapper>
				);

				const autocomplete = screen.getByTestId("autocomplete");
				const buttonsInAutocomplete = await within(autocomplete).findAllByRole("button");
				const additionalPropertiesButton = buttonsInAutocomplete.find((button) =>
					[button["ariaLabel"], button["title"]].includes(ADDITIONAL_PROPERTIES_TITLE)
				);

				// eslint-disable-next-line @typescript-eslint/no-unused-expressions
				expect(additionalPropertiesButton).to.not.be.undefined;
			});
		});
	});

	describe("selected/edit item value identity", () => {
		test("passes the same converted value reference to Autocomplete across renders with an unchanged selectedItem.data reference", () => {
			capturedAutocompleteValues.length = 0;

			const selectedItem = createTestSelectedItem();
			const { rerender } = render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, selectedItemOverride: selectedItem })} />
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection
						{...createTestProps({ readonly: false, label: "rerendered", selectedItemOverride: selectedItem })}
					/>
				</TestWrapper>
			);

			expect(capturedAutocompleteValues).toHaveLength(2);
			expect(capturedAutocompleteValues[1]).toBe(capturedAutocompleteValues[0]);
		});

		test("produces a newly converted value with correct content when selectedItem.data reference changes", () => {
			capturedAutocompleteValues.length = 0;

			const firstSelectedItem = createTestSelectedItem();
			const secondSelectedItem: Items<SingleSelectionItem | undefined> = {
				loadingState: "loaded",
				data: { label: "test item 2", docRef: "item/2" }
			};

			const { rerender } = render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, selectedItemOverride: firstSelectedItem })} />
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, selectedItemOverride: secondSelectedItem })} />
				</TestWrapper>
			);

			expect(capturedAutocompleteValues).toHaveLength(2);
			expect(capturedAutocompleteValues[1]).not.toBe(capturedAutocompleteValues[0]);
			expect(capturedAutocompleteValues[1]).toMatchObject({ label: "test item 2", value: "item/2" });
		});

		test("clears the cache across an unload-then-reload cycle instead of leaking a stale converted value", () => {
			capturedAutocompleteValues.length = 0;

			const firstSelectedItem = createTestSelectedItem();
			const reloadedSelectedItem: Items<SingleSelectionItem | undefined> = {
				loadingState: "loaded",
				data: { label: "test item 1", docRef: "item/1" }
			};

			const { rerender } = render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, selectedItemOverride: firstSelectedItem })} />
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection
						{...createTestProps({ readonly: false, selectedItemOverride: { loadingState: "missing" } })}
					/>
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, selectedItemOverride: reloadedSelectedItem })} />
				</TestWrapper>
			);

			// 4 captures, not 3: the deselect-triggered componentDidUpdate nonce bump forces one extra
			// render before the reload (still correctly undefined, not stale) in addition to the 3
			// value-changing renders (selected -> undefined -> undefined -> reloaded-selected).
			expect(capturedAutocompleteValues).toHaveLength(4);
			expect(capturedAutocompleteValues[1]).toBeUndefined();
			expect(capturedAutocompleteValues[2]).toBeUndefined();
			expect(capturedAutocompleteValues[3]).not.toBe(capturedAutocompleteValues[0]);
			expect(capturedAutocompleteValues[3]).toMatchObject({ label: "test item 1", value: "item/1" });
		});

		test("passes the same converted editItem reference to Autocomplete across renders with an unchanged editItem reference", () => {
			capturedAutocompleteValues.length = 0;

			const editItem: SingleSelectionItem = { label: "edited item", docRef: "item/3" };
			const { rerender } = render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, editItem })} />
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, label: "rerendered", editItem })} />
				</TestWrapper>
			);

			expect(capturedAutocompleteValues).toHaveLength(2);
			expect(capturedAutocompleteValues[1]).toBe(capturedAutocompleteValues[0]);
		});

		test("clears the editItem cache once editItem becomes undefined", () => {
			capturedAutocompleteValues.length = 0;

			const editItem: SingleSelectionItem = { label: "edited item", docRef: "item/3" };
			const { rerender } = render(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false, editItem })} />
				</TestWrapper>
			);

			rerender(
				<TestWrapper>
					<DropDownSelection {...createTestProps({ readonly: false })} />
				</TestWrapper>
			);

			expect(capturedAutocompleteValues).toHaveLength(2);
			expect(capturedAutocompleteValues[1]).toBeUndefined();
		});
	});
});

function createTestProps(params: {
	readonly: boolean;
	itemSelected?: boolean;
	editItemFormModelsPresent?: boolean;
	selectedItemOverride?: Items<SingleSelectionItem | undefined>;
	editItem?: SingleSelectionItem;
	label?: string;
}): SingleSelectionProps {
	const { readonly, itemSelected, editItemFormModelsPresent, selectedItemOverride, editItem, label } = params ?? {};

	return {
		label: label ?? TEST_LABEL,
		items: createTestItems(),
		itemsFullCount: TEST_ITEMS_FULL_COUNT,
		localizableKeyPrefix: TEST_LOCALIZABLE_KEY_PREFIX,
		selectedItem: selectedItemOverride ?? (itemSelected ? createTestSelectedItem() : { loadingState: "missing" }),
		editItem,
		readonly,
		onSelectItem() {
			/* noop */
		},
		onSearchItem() {
			/* noop */
		},
		onSubmitEditItemDocument() {
			/* noop */
		},
		onCancelEditItemDocument() {
			/* noop */
		},
		onEditItem() {
			/* noop */
		},
		editItemFormModels: editItemFormModelsPresent ? ({} as Relationship.FormModels) : undefined
	};
}

function createTestItems(): Items<SingleSelectionItem[]> {
	return {
		loadingState: "loaded",
		data: [
			{ label: "test item 1", docRef: "item/1" },
			{ label: "test item 2", docRef: "item/2" }
		]
	};
}

function createTestSelectedItem(): Items<SingleSelectionItem | undefined> {
	return {
		loadingState: "loaded",
		data: { label: "test item 1", docRef: "item/1" }
	};
}
