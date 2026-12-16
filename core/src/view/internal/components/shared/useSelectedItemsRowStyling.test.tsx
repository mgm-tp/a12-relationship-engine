// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { Provider } from "react-redux";

import { renderHook } from "@testing-library/react";
import { legacy_configureStore as configureStore } from "redux-mock-store";
import { vi, test, expect, describe, afterEach, beforeEach } from "vitest";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import { LocalizerContext, type LocalizerContextProps } from "@com.mgmtp.a12.utils/utils-localization-react";
import type { RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import { UiStateSelectors, type ChangelogSelectors } from "../../../../store/index.js";

import { mergeRowStyleGetters } from "./mergeRowStyleGetters.js";
import { SelectedItemsRowClassName, useSelectedItemsRowStyling } from "./useSelectedItemsRowStyling.js";

const LIFECYCLE: ChangelogSelectors.LifecycleSets = {
	added: ["doc-added"],
	removed: ["doc-removed"],
	withdrawn: ["doc-withdrawn"],
	inherited: []
};

const LOCALIZER_CONTEXT = {
	localizer: (localizable: { readonly key?: string }) => `localized:${localizable.key}`
} as unknown as LocalizerContextProps;

function stylingHook() {
	const wrapper = ({ children }: React.PropsWithChildren) => (
		<Provider store={configureStore()({})}>
			<LocalizerContext.Provider value={LOCALIZER_CONTEXT}>{children}</LocalizerContext.Provider>
		</Provider>
	);
	const { result } = renderHook(() => useSelectedItemsRowStyling("activity", LIFECYCLE, false), { wrapper });

	return result.current;
}

function rowParams(id: string) {
	return { row: { id, modelId: "Model" }, rowIndex: 0 } as Parameters<RowStyleGetter<JSONDocument>>[0];
}

function styleFor(id: string) {
	return stylingHook()(rowParams(id));
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.useSelectedItemsRowStyling", () => {
	beforeEach(() => {
		vi.spyOn(UiStateSelectors, "selectedItem").mockReturnValue(() => undefined);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("an added row is highlighted as success and marked added", () => {
		expect(styleFor("doc-added")).toStrictEqual({
			selected: false,
			highlightVariant: "success",
			className: SelectedItemsRowClassName.added
		});
	});

	// Not disabled: the DataTable would disable the row's Restore action with it.
	test("removed and withdrawn rows are non-interactive, described and marked removed, but not disabled", () => {
		const expected = {
			selected: false,
			disabled: false,
			highlightVariant: "inactive",
			interactive: false,
			title: expect.stringContaining("localized:") as unknown as string,
			className: SelectedItemsRowClassName.removed
		};

		expect(styleFor("doc-removed")).toStrictEqual(expected);
		expect(styleFor("doc-withdrawn")).toStrictEqual(expected);
	});

	test("a consumer's rowStyling cannot disable a removed row, which would block its Restore", () => {
		const consumerStyling: RowStyleGetter<JSONDocument> = () => ({ disabled: true });
		const merged = mergeRowStyleGetters(stylingHook(), consumerStyling);

		expect(merged(rowParams("doc-removed")).disabled).toBe(false);
		expect(merged(rowParams("doc-persisted")).disabled).toBe(true);
	});

	test("a row without pending change carries no styling", () => {
		expect(styleFor("doc-persisted")).toStrictEqual({ selected: false });
	});
});
