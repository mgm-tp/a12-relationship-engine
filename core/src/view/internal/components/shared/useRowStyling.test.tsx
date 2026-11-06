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

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyles, RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { DualPaneNG } from "../dualPane/DualPane.js";

import { useRowStyling } from "./useRowStyling.js";

function buildParams(row: Partial<JSONDocument> = {}): Parameters<RowStyleGetter<JSONDocument>>[0] {
	return { row: { id: "row-1", ...row } as JSONDocument, rowIndex: 0 };
}

function renderUseRowStyling(
	internal: RowStyleGetter<JSONDocument>,
	rowStyling: Parameters<typeof useRowStyling>[1],
	pane: DualPaneNG.PaneContext["pane"],
	readonly: boolean
) {
	return renderHook(() => useRowStyling(internal, rowStyling, pane, readonly));
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.useRowStyling", () => {
	test("readonly false, no consumer: returns the internal reference unchanged", () => {
		const internal: RowStyleGetter<JSONDocument> = () => ({ disabled: true });
		const { result } = renderUseRowStyling(internal, undefined, "selectedItems", false);

		expect(result.current).toBe(internal);
	});

	test("readonly false with a consumer: internal wins disabled/selected/highlightVariant, consumer keys pass through", () => {
		const internal: RowStyleGetter<JSONDocument> = () => ({
			disabled: true,
			selected: true,
			highlightVariant: "success"
		});
		const consumerStyles: RowStyles & { customKey: string } = {
			disabled: false,
			className: "consumer-class",
			style: { color: "red" },
			title: "consumer-title",
			interactive: true,
			customKey: "kept"
		};
		const rowStyling = () => consumerStyles;
		const { result } = renderUseRowStyling(internal, rowStyling, "selectedItems", false);

		expect(result.current(buildParams())).toStrictEqual({
			...consumerStyles,
			disabled: true,
			selected: true,
			highlightVariant: "success"
		});
	});

	test("readonly true: interactive is forced false while every other merged key survives", () => {
		const internal: RowStyleGetter<JSONDocument> = () => ({
			disabled: true,
			selected: true,
			highlightVariant: "success"
		});
		const consumerStyles: RowStyles & { customKey: string } = {
			className: "consumer-class",
			style: { color: "red" },
			title: "consumer-title",
			interactive: true,
			customKey: "kept"
		};
		const rowStyling = () => consumerStyles;
		const { result } = renderUseRowStyling(internal, rowStyling, "selectedItems", true);

		expect(result.current(buildParams())).toStrictEqual({
			...consumerStyles,
			disabled: true,
			selected: true,
			highlightVariant: "success",
			interactive: false
		});
	});

	test("readonly true forces interactive: false even when the consumer requests interactive: true", () => {
		const internal: RowStyleGetter<JSONDocument> = () => ({});
		const rowStyling = () => ({ interactive: true }) as RowStyles;
		const { result } = renderUseRowStyling(internal, rowStyling, "selectedItems", true);

		expect(result.current(buildParams()).interactive).toBe(false);
	});

	test("injects the pane into the consumer callback", () => {
		const internal: RowStyleGetter<JSONDocument> = () => ({});
		const rowStyling = vi.fn(() => ({}) as RowStyles);
		const { result } = renderUseRowStyling(internal, rowStyling, "availableItems", false);
		const params = buildParams();

		result.current(params);

		expect(rowStyling).toHaveBeenCalledWith({ ...params, pane: "availableItems" });
	});

	test("does not mutate the internal or consumer result objects", () => {
		const internalStyles: RowStyles = { disabled: true };
		const consumerStyles: RowStyles = { selected: true };
		const internal: RowStyleGetter<JSONDocument> = () => internalStyles;
		const rowStyling = () => consumerStyles;
		const { result } = renderUseRowStyling(internal, rowStyling, "selectedItems", true);

		result.current(buildParams());

		expect(internalStyles).toStrictEqual({ disabled: true });
		expect(consumerStyles).toStrictEqual({ selected: true });
	});
});
