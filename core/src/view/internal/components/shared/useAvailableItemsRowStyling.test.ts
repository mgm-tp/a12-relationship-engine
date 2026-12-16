// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { renderHook } from "@testing-library/react";
import { test, expect, describe } from "vitest";

import type { JSONDocument } from "@com.mgmtp.a12.overviewengine/overviewengine-core";
import type { RowStyleGetter } from "@com.mgmtp.a12.widgets/widgets-core";

import type { ChangelogSelectors } from "../../../../store/index.js";

import { useAvailableItemsRowStyling } from "./useAvailableItemsRowStyling.js";

function lifecycleOf(sets: Partial<ChangelogSelectors.LifecycleSets>): ChangelogSelectors.LifecycleSets {
	return { added: [], removed: [], withdrawn: [], inherited: [], ...sets };
}

function styleFor(
	id: string,
	lifecycle: ChangelogSelectors.LifecycleSets,
	alreadyLinked: ReadonlySet<string>,
	duplicatesAllowed: boolean
) {
	const { result } = renderHook(() => useAvailableItemsRowStyling(lifecycle, alreadyLinked, duplicatesAllowed));

	return result.current({ row: { id } } as Parameters<RowStyleGetter<JSONDocument>>[0]);
}

describe("com.mgmtp.a12.relationshipengine-core.view.internal.components.shared.useAvailableItemsRowStyling", () => {
	test("duplicates allowed: added and already-linked rows stay enabled", () => {
		const lifecycle = lifecycleOf({ added: ["doc-added"] });
		const alreadyLinked = new Set(["doc-linked"]);

		expect(styleFor("doc-added", lifecycle, alreadyLinked, true)).toStrictEqual({});
		expect(styleFor("doc-linked", lifecycle, alreadyLinked, true)).toStrictEqual({});
	});

	test("duplicates not allowed: a row added in this session is disabled", () => {
		expect(styleFor("doc-added", lifecycleOf({ added: ["doc-added"] }), new Set(), false)).toStrictEqual({
			disabled: true
		});
	});

	test("duplicates not allowed: an already-linked row is disabled", () => {
		expect(styleFor("doc-linked", lifecycleOf({}), new Set(["doc-linked"]), false)).toStrictEqual({
			disabled: true
		});
	});

	test("duplicates not allowed: a linked row that was removed or withdrawn is enabled", () => {
		const alreadyLinked = new Set(["doc-removed", "doc-withdrawn"]);
		const lifecycle = lifecycleOf({ removed: ["doc-removed"], withdrawn: ["doc-withdrawn"] });

		expect(styleFor("doc-removed", lifecycle, alreadyLinked, false)).toStrictEqual({});
		expect(styleFor("doc-withdrawn", lifecycle, alreadyLinked, false)).toStrictEqual({});
	});

	test("duplicates not allowed: an unrelated row is enabled", () => {
		expect(styleFor("doc-new", lifecycleOf({ added: ["doc-added"] }), new Set(["doc-linked"]), false)).toStrictEqual(
			{}
		);
	});
});
