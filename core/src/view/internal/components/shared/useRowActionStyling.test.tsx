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

import { renderHook } from "@testing-library/react";
import { vi, test, expect, describe } from "vitest";

import type { JSONDocument, OverviewModel, OverviewEngineApi } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import type { DualPaneNG } from "../dualPane/DualPane.js";

import { useRowActionStyling } from "./useRowActionStyling.js";

function buildParams(): { row: JSONDocument; button: OverviewModel.Button } {
	return { row: { id: "row-1" } as JSONDocument, button: { event: "SOME_EVENT" } as OverviewModel.Button };
}

function renderUseRowActionStyling(
	internal: OverviewEngineApi.RowActionStyling,
	rowActionStyling: Parameters<typeof useRowActionStyling>[1],
	pane: DualPaneNG.PaneContext["pane"],
	readonly: boolean
) {
	return renderHook(() => useRowActionStyling(internal, rowActionStyling, pane, readonly));
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.useRowActionStyling", () => {
	test("readonly false, no consumer: returns the internal reference unchanged", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({ disabled: true });
		const { result } = renderUseRowActionStyling(internal, undefined, "selectedItems", false);

		expect(result.current).toBe(internal);
	});

	test("readonly false: internal hidden:true discards the consumer's state whole (same reference)", () => {
		const hiddenState: OverviewEngineApi.RowActionStyling.IndividualRowActionState = { hidden: true };
		const internal: OverviewEngineApi.RowActionStyling = () => hiddenState;
		const rowActionStyling = () => ({ disabled: false });
		const { result } = renderUseRowActionStyling(internal, rowActionStyling, "selectedItems", false);

		expect(result.current(buildParams())).toBe(hiddenState);
	});

	test("readonly false: otherwise merges consumer keys with internal's disabled precedence", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({ disabled: true });
		const consumerState = {
			disabled: false,
			customKey: "kept"
		} as OverviewEngineApi.RowActionStyling.IndividualRowActionState & {
			customKey: string;
		};
		const rowActionStyling = () => consumerState;
		const { result } = renderUseRowActionStyling(internal, rowActionStyling, "selectedItems", false);

		expect(result.current(buildParams())).toStrictEqual({ ...consumerState, disabled: true });
	});

	test("readonly true + hidden: true: the same object reference is returned", () => {
		const hiddenState: OverviewEngineApi.RowActionStyling.IndividualRowActionState = { hidden: true };
		const internal: OverviewEngineApi.RowActionStyling = () => hiddenState;
		const { result } = renderUseRowActionStyling(internal, undefined, "selectedItems", true);

		expect(result.current(buildParams())).toBe(hiddenState);
	});

	test("readonly true + hidden: false: becomes {hidden: false, disabled: true}", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({ hidden: false });
		const { result } = renderUseRowActionStyling(internal, undefined, "selectedItems", true);

		expect(result.current(buildParams())).toStrictEqual({ hidden: false, disabled: true });
	});

	test("readonly true + undefined state: becomes {disabled: true}", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => undefined;
		const { result } = renderUseRowActionStyling(internal, undefined, "selectedItems", true);

		expect(result.current(buildParams())).toStrictEqual({ disabled: true });
	});

	test("readonly true + consumer disabled: false: cannot be re-enabled, forced to disabled: true", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({});
		const rowActionStyling = () => ({ disabled: false });
		const { result } = renderUseRowActionStyling(internal, rowActionStyling, "selectedItems", true);

		expect(result.current(buildParams())).toStrictEqual({ disabled: true });
	});

	test("readonly true: other keys survive alongside the forced disabled: true", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({});
		const consumerState = {
			disabled: false,
			customKey: "kept"
		} as OverviewEngineApi.RowActionStyling.IndividualRowActionState & {
			customKey: string;
		};
		const rowActionStyling = () => consumerState;
		const { result } = renderUseRowActionStyling(internal, rowActionStyling, "selectedItems", true);

		expect(result.current(buildParams())).toStrictEqual({ customKey: "kept", disabled: true });
	});

	test("injects the pane into the consumer callback", () => {
		const internal: OverviewEngineApi.RowActionStyling = () => ({});
		const rowActionStyling = vi.fn(() => ({}));
		const { result } = renderUseRowActionStyling(internal, rowActionStyling, "availableItems", false);
		const params = buildParams();

		result.current(params);

		expect(rowActionStyling).toHaveBeenCalledWith({ ...params, pane: "availableItems" });
	});
});
