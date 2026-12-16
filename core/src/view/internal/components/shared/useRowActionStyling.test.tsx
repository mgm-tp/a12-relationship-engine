// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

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
